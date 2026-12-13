# MAR L02 — #22 隔离试产交接

仅供 Toolkit #22 新 Markdown 教学验收；不更新正式课程、STATUS、manifest、工程门禁或发布权限。

- 工作区基线 `b73517648dc0cdcfdf19f0c2617ba2e2bdef3aee`；R0 Gate A 工程 `sourceSha` 为 `78be98ad43752c007767bf1e66d4d8bd3e09ab59`。固定快照中的 model.go、driver.go、protocol.go 与 runtime_test.go 已逐字节对照该 Git 对象；路径及 SHA-256 见本次操作者计划。验收结论须从固定文件核对，不把本简报当新的事实来源。
- L02「消息角色、CallID 与完整工具组」，运行机制型，阶段 R0，知识 K1 的直接前置为 K0；单元前置 L01 已发布。课号、课型、目标与顺序取自 Learning Plan §4.1，知识映射取自 `docs/course-v2/knowledge-map.json`，发布仅由 STATUS 与 manifest 核对。
- 目标：学员手推第二轮消息，并用错 ID／半组反例解释为何失败不会进入下一轮。沿 `internal/model/model.go`、`internal/runtime/driver.go` 和 `internal/runtime/protocol.go` 核对角色、ID、复制、工具读与接纳边界。
- 固定 Scenario：`R0-X01A` 的 `TestR0X01A_ReadDocument/actual`，`R0-X02` 的 `TestR0X02_InvalidProposal/wrong_tool_result_ID`。原记录为 `docs/architecture/stages/R0-Acceptance.md`、`docs/architecture/engineering/examples/r0-accepted.json` 与 `docs/course-v2/l02-candidate/REVIEW.md`；后者仅为历史工程证据，不作课程源。预测在答案和执行轨迹之前交给读者。
- R0 已验收实现只限该固定工程与 Scenario。纸上推演、反事实和来源检查不是本次 Go 实测；不测试 Provider、持久恢复、R1、多工具或浏览器。所有者接受、正式课程修改和发布不在本次授权内。
