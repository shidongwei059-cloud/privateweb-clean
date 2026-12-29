// Offline, deterministic contact-occlusion baker. Run with tools/bake.mjs.
#include <embree4/rtcore.h>
#include <webp/encode.h>

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <stdexcept>
#include <vector>

struct V {
    float x, y, z;
    V operator+(V a) const { return {x + a.x, y + a.y, z + a.z}; }
    V operator*(float s) const { return {x * s, y * s, z * s}; }
    V unit() const { return *this * (1.f / std::sqrt(x*x+y*y+z*z)); }
};
struct Chart {
    float x, y, width, height;
    V origin, u, v, normal;
};
struct Sample {
    V start, dir;
};
struct Header { uint32_t size, pad, triangles, charts; };
static_assert(sizeof(Chart)==16*sizeof(float));

static void receive(void *data, size_t bytes) {
    if (fread(data, 1, bytes, stdin) != bytes)
        throw std::runtime_error("Unexpected end of bake input");
}

// Cosine-weighted low discrepancy hemisphere. Trace eight neighbouring
// texels as a single coherent packet. Each sample also moves within the
// texel to capture fine occluders (grilles, cables and chair legs).
constexpr int samples = 56;
constexpr float reach = .92f;
static void bake(RTCScene scene, const Chart &c, int size, float *image) {
    const int w = int(c.width), h = int(c.height);
    const V du = c.u * (1.f/w), dv = c.v * (1.f/h);
    const V tangent = du.unit(), bitangent = dv.unit();
    Sample rays[samples];
    for (int i = 0; i < samples; ++i) {
        const float q = (i + .5f)/samples;
        const float angle = i * 2.39996323f;
        const float x = std::fmod(i*.754877666f, 1.f)*.94f+.03f;
        const float y = std::fmod(i*.569840291f, 1.f)*.94f+.03f;
        const V disk = tangent * std::cos(angle) + bitangent * std::sin(angle);
        rays[i] = {du*x + dv*y + c.normal*.0014f,
                   disk*std::sqrt(q) + c.normal*std::sqrt(1.f-q)};
    }
    for (int y = 0; y < h; ++y) {
        for (int x = 0; x < w; x += 8) {
            alignas(32) int valid[8];
            float occlusion[8]{};
            RTCRayHit8 query{};
            for (int j = 0; j < 8; ++j) {
                valid[j] = x+j < w ? -1 : 0;
                query.ray.tnear[j] = .0002f;
                query.ray.mask[j] = ~0u;
            }
            const V p = c.origin + du*float(x) + dv*float(y);
            for (auto sample : rays) {
                const V start = p + sample.start;
                auto &ray = query.ray;
                for (int j = 0; j < 8; ++j) {
                    const V origin = start + du*float(j);
                    ray.org_x[j] = origin.x;
                    ray.org_y[j] = origin.y;
                    ray.org_z[j] = origin.z;
                    ray.dir_x[j] = sample.dir.x;
                    ray.dir_y[j] = sample.dir.y;
                    ray.dir_z[j] = sample.dir.z;
                    ray.tfar[j] = reach;
                    query.hit.geomID[j] = RTC_INVALID_GEOMETRY_ID;
                }
                rtcIntersect8(valid, scene, &query);
                for (int j = 0; j < 8; ++j) {
                    const float weight = 1.f-ray.tfar[j]/reach;
                    occlusion[j] += weight*weight;
                }
            }
            for (int j = 0; j < 8 && x+j < w; ++j)
                image[(int(c.y)+y)*size+int(c.x)+x+j] = 1.f-occlusion[j]/samples;
        }
    }
}

// Clamp every tap inside its own chart. Dilate the result across the
// gutters for compression and bilinear filtering, keeping (0,0) white.
static void finish(const Chart &c, int size, int pad, const float *image, uint8_t *rgb) {
    const int w = int(c.width), h = int(c.height);
    for (int y = -pad; y < h+pad; ++y) {
        for (int x = -pad; x < w+pad; ++x) {
            const auto at = [&](int i, int j) {
                return image[(int(c.y)+std::clamp(j,0,h-1))*size + int(c.x)+std::clamp(i,0,w-1)];
            };
            const float center = at(x,y);
            float sum = center*6.f, total = 6.f;
            for (int j = -1; j <= 1; ++j) for (int i = -1; i <= 1; ++i) {
                if (!i && !j) continue;
                const float val = at(x+i,y+j);
                const float delta = (val-center)*8.f;
                const float weight = (i && j ? .5f : 1.f)/(1.f+delta*delta);
                sum += val*weight;
                total += weight;
            }
            const int offset = (int(c.y)+y)*size + int(c.x)+x;
            const int value = std::clamp(int(sum*255.f/total+.5f),0,255);
            std::fill_n(rgb+offset*3,3,uint8_t(value));
        }
    }
}

int main() {
    Header h{};
    receive(&h,sizeof(h));
    if (!h.size || h.size>8192 || h.charts>100000 || h.triangles>5000000)
        throw std::runtime_error("Invalid scene size");
    RTCDevice device = rtcNewDevice(nullptr);
    if(!device) throw std::runtime_error("Could not start Embree");
    RTCScene scene = rtcNewScene(device);
    RTCGeometry mesh = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
    auto *vertices = rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,h.triangles*3);
    auto *indices = static_cast<uint32_t*>(rtcSetNewGeometryBuffer(mesh,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,h.triangles));
    receive(vertices, h.triangles*9*sizeof(float));
    for (uint32_t i=0; i<h.triangles*3; ++i) indices[i]=i;
    rtcCommitGeometry(mesh);
    rtcAttachGeometry(scene,mesh);
    rtcReleaseGeometry(mesh);
    rtcCommitScene(scene);
    std::vector<Chart> charts(h.charts);
    receive(charts.data(),h.charts*sizeof(Chart));
    for (const auto &c:charts) {
        if (!(c.x>=h.pad && c.y>=h.pad && c.width>=1 && c.height>=1 &&
              c.x+c.width+h.pad<=h.size && c.y+c.height+h.pad<=h.size))
            throw std::runtime_error("Chart outside atlas");
    }
    std::vector<float> image(h.size*h.size,1.f);
    std::vector<uint8_t> rgb(h.size*h.size*3,255);
    #pragma omp parallel for schedule(dynamic)
    for (size_t i=0;i<charts.size();i++)
        bake(scene,charts[i],h.size,image.data());
    rtcReleaseScene(scene);
    rtcReleaseDevice(device);
    #pragma omp parallel for schedule(dynamic)
    for (size_t i=0;i<charts.size();i++)
        finish(charts[i],h.size,h.pad,image.data(),rgb.data());

    uint8_t *compressed = nullptr;
    size_t bytes = 0;
    // Dense book spines and lattice screens make some atlases harder to
    // encode. Cap their download cost without shrinking the large panels.
    for (float quality : {72.f, 52.f, 40.f, 30.f, 24.f}) {
        WebPFree(compressed);
        compressed = nullptr;
        bytes = WebPEncodeRGB(rgb.data(),h.size,h.size,3*h.size,quality,&compressed);
        if (!bytes) return 1;
        std::fprintf(stderr,"   q%.0f %zu bytes\n",quality,bytes);
        if (bytes <= 150000) break;
    }
    if (fwrite(compressed,1,bytes,stdout)!=bytes) return 1;
    WebPFree(compressed);
    return 0;
}
