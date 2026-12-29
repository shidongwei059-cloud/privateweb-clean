#!/usr/bin/env python3
"""Package an already built FloorZero.zip for a Debian x86-64 host."""
import argparse
import gzip
import hashlib
import io
import ipaddress
import shlex
import tarfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
VERSION = "v24.24.0"
NODE_SHA256 = "dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def bundle(release, runtime):
    unpacked = io.BytesIO()
    with tarfile.open(fileobj=unpacked, mode="w") as archive:
        def add(name, data, mode=0o644):
            info = tarfile.TarInfo(name)
            info.mode = mode
            info.size = len(data)
            archive.addfile(info, io.BytesIO(data))

        if sha(runtime.read_bytes()) != NODE_SHA256:
            raise ValueError("Wrong runtime archive or checksum mismatch")
        with tarfile.open(runtime, "r:gz") as tf:
            prefix = "node-" + VERSION + "-linux-x64/"
            add("node", tf.extractfile(prefix + "bin/node").read(), 0o755)
            add("NODE-LICENSE", tf.extractfile(prefix + "LICENSE").read())
        with zipfile.ZipFile(release) as z:
            for name in ["play.mjs", "THIRD_PARTY_NOTICES.txt", "dist/index.html"]:
                add(name, z.read("FloorZero/" + name))
            for item in z.namelist():
                if not item.startswith("FloorZero/dist/assets/"):
                    continue
                short = item.removeprefix("FloorZero/")
                if not Path(short).name or short != "dist/assets/" + Path(short).name:
                    raise ValueError("Invalid public asset path")
                raw = z.read(item)
                if short.endswith(".gz") and gzip.decompress(raw) != z.read(item[:-3]):
                    raise ValueError("Precompressed asset differs from original: " + short)
                add(short, raw)
        for name in ("start.mjs", "probe.mjs", "floorzero.service"):
            add(name, (HERE / name).read_bytes())
    payload = gzip.compress(unpacked.getvalue(), compresslevel=6, mtime=0)
    header = (HERE / "install.sh").read_text(encoding="utf-8")
    header = header.replace("@SIZE@", str(len(payload))).replace("@DIGEST@", sha(payload))
    return header.rstrip().encode() + b"\n" + payload


def deploy_files(out, host, data):
    target = str(ipaddress.IPv4Address(host))
    digest = sha(data)
    # Use the system SSH client for host-key checks and password entry.
    # The same connection carries the file and performs the verified install.
    remote = (
        "set -eu; umask 077; f=$(mktemp /root/.floorzero-XXXXXXXX); "
        "trap 'rm -f -- $f' EXIT; cat > $f; "
        "echo " + digest + " $f | sha256sum -c -; "
        "FLOORZERO_PUBLIC_IP=" + target + " bash $f"
    )
    ssh = (
        "ssh -T -o StrictHostKeyChecking=ask -o ForwardAgent=no "
        "-o ClearAllForwardings=yes -o ConnectTimeout=20 -o ServerAliveInterval=20 "
        "-p 22 root@" + target + " "
    )
    win = (
        "@echo off\r\nsetlocal DisableDelayedExpansion\r\n"
        'cd /d "%~dp0" || exit /b 1\r\n'
        "echo Installing Floor Zero on " + target + " via OpenSSH.\r\n"
        "echo Enter your server password only at the SSH prompt.\r\n"
        + ssh + '"' + remote + '" < "FloorZero.run"\r\n'
        'set "rc=%errorlevel%"\r\n'
        'if not "%rc%"=="0" echo Installation failed. See the message above.\r\n'
        "pause\r\nexit /b %rc%\r\n"
    )
    unix = (
        "#!/bin/sh\nset -eu\n"
        'cd "$(dirname "$0")"\n'
        "echo 'Installing Floor Zero on " + target + " via OpenSSH.'\n"
        + ssh + shlex.quote(remote) + " < FloorZero.run\n"
    )
    guide = (HERE / "instructions.txt").read_text(encoding="utf-8").replace("@HOST@", target)
    files = {
        "FloorZero.run": (data, 0o644),
        "Install.cmd": (win.encode("ascii"), 0o644),
        "Install.command": (unix.encode("ascii"), 0o755),
        "Readme.txt": (guide.encode("utf-8-sig"), 0o644),
        "SHA256SUMS": ((digest + "  FloorZero.run\n").encode("ascii"), 0o644),
    }
    out.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out / "FloorZero-Deploy.zip", "w") as z:
        for name, (contents, permissions) in files.items():
            entry = zipfile.ZipInfo("FloorZero-Deploy/" + name)
            entry.create_system = 3
            entry.external_attr = (0o100000 | permissions) << 16
            z.writestr(entry, contents)
    (out / "FloorZero.run").write_bytes(data)
    print(f"Installer {len(data)} bytes SHA256 {digest}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--release", type=Path, default=HERE.parents[1] / "release/FloorZero.zip")
    ap.add_argument("--runtime", type=Path, required=True)
    ap.add_argument("--host", type=ipaddress.IPv4Address, required=True)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    deploy_files(args.out, args.host, bundle(args.release, args.runtime))
