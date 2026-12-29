# 将正式版安装到 Debian VPS

适用于运行 systemd 的 Debian 11 及以上版本，x86_64。无需在服务器上安装 Node.js 或 npm。生成的客户端脚本面向指定的 IPv4 地址，通过 OpenSSH 连接 22 端口。无论在哪台机器上构建，都不要把服务器密码写入脚本。公钥或密码验证由本机的 SSH 客户端负责。

## 在项目根目录构建

已有项目依赖时可跳过 npm ci。构建端需要 Linux、项目支持的 Node.js 版本和 Python 3.9 或更高版本。把示例地址 192.0.2.1 换成目标服务器的公网 IPv4 地址。

```sh
npm ci
npm run release
curl -fSL https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.gz -o release/node-v24.24.0-linux-x64.tar.gz
python3 ops/debian/build.py --release release/FloorZero.zip \
  --runtime release/node-v24.24.0-linux-x64.tar.gz \
  --host 192.0.2.1 --out release/debian
```

打包程序会对照固定的 SHA-256 校验 Node.js 官方发行包，并逐个核对压缩资源与原件。升级运行环境时要一起更新下载地址、版本号和官方校验值。

## 安装和验证

- Windows、macOS 或 Linux 用户解压 `FloorZero-Deploy.zip` 后，按其中的 `Readme.txt` 操作。启动程序会用一次 SSH 连接传输并校验安装包。第一次连接时请先核对主机密钥指纹。
- 通过 SFTP 安装时，仅需上传 `FloorZero.run`。在目标主机执行 `bash /root/FloorZero.run`。可传入 `80` 或 `3000` 作为唯一参数，固定使用一个端口。
- 单独的 `install.sh` 是构建模板，只有成品附带经过校验的运行文件。部署包仅包含公开网页资源、打包的服务端、运行环境、许可、服务配置和检查脚本，不携带试胆版页面、开发仓库或测试数据。
- 安装前会在回环地址临时启动服务，验证首页、健康检查、联机握手，以及试胆与服务端文件不可访问。端口冲突时不会关闭已有服务。首次安装若启动或健康检查失败，会撤销本次创建的服务和应用目录。
- 应用目录为 `/opt/floorzero`，服务配置为 `/etc/systemd/system/floorzero.service`。重复运行同一安装包时会检查正在运行的服务，不主动重启。已有不同版本或冲突名称时不会覆盖。
- 主机内验证成功后，还需从另一网络访问 `http://服务器地址/healthz` 和游戏首页，并测试多人房间。若绑定了 3000，网址中也需写明端口。HTTP 部署不会自动配置证书或修改安全组。
