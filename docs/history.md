# 版本边界与历史恢复

## 旧工具已冻结

[历史标签 history/pre-typescript](https://github.com/linko-zhao/learning-toolkit/tree/history/pre-typescript) 固定于 #48 合并后的提交 `d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72`。这是旧工具的完整恢复点。需要旧生产流程时请独立检出，保留原包、锁和安装目录。新版不提供旧命令别名、课程元数据兼容层、内容生产或批准功能。

本轮提取了 GFM 解析与位置、稳定诊断、允许根与真实路径检查、静态 SVG 判别及对应负例。资源链接改为单次解码，允许调用方显式扩大根，配置路径保持字面值。旧工具的范围与已知失败见[历史审计](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/m0-a/history.md)。评估、课程夹具、旧规范与讨论仅在历史提交维护。

## 固定依据

- [设计规格 1.0](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/baselines/v1.0/learning-toolkit-spec-v1.0.md)与[作者基线](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/baselines/v1.0/learning-toolkit-authoring-v1.0.md)。任务编号和阶段依赖采用 [#31](https://github.com/linko-zhao/learning-toolkit/issues/31) 最新正文。
- [双仓差异矩阵](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/m0-a/baselines.md)、[固定资源清单](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/m0-a/baselines.sha256.json)及[隔离试写](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/m0-a/trial/cache.md)。后续用固定提交和摘要核对真实输入。LDS 0.3.0 的正式 ZIP 尚未随本包分发，分发前核实许可。
- [M0-A 复核](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/docs/m0-a/README.md)和 [M0-B 独立恢复结果](https://github.com/linko-zhao/learning-toolkit/issues/40#issuecomment-7942127709)。旧工具在 Linux 的 Node 22.24.0 和 24.22.3 下各 92 通过、0 失败、4 项平台跳过。此计数只适用于历史提交。

## 在新目录复核旧工具

需要支持 SHA-256 仓库的 Git、Node.js 22+、npm 及可获取的锁定依赖。下列命令只操作临时副本。

```bash
set -e
work=$(mktemp -d)
git clone --single-branch --branch history/pre-typescript https://github.com/linko-zhao/learning-toolkit.git "$work/toolkit"
cd "$work/toolkit"
test "$(git rev-parse HEAD)" = d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72
git fsck --full
echo "b307e2c3dd80887a197232f7147bcf8d51a1334e06686d2baf619fb05b1d06dd  package-lock.json" | sha256sum -c -
npm ci --ignore-scripts --no-audit --no-fund
npm test
```

制包、首装、回滚与锁验证按[旧安装契约](https://github.com/linko-zhao/learning-toolkit/blob/d07b6cd3cda3e8250e26c258e3a9e300ceee03ecbcf328569d4457a74b63cc72/spec/installation-v1.md)操作。标签不包含 npm 注册表、系统工具或课程仓库。遇到摘要漂移、恢复失败或未固定的活跃调用，请停止切换并在 #40 记录差异。不得覆盖课程原件。
