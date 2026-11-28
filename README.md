# 志愿者任用期同步与账号重新启用

本地联调使用 Node.js 22 和 npm，依赖均来自运行时标准库。所有资料由合成的登记、时点和来路组成，凭据只用于本机联调。

运行 `npm ci --offline --no-audit --no-fund` 确认锁定依赖，`npm test` 校核资料接口和参与方样例。运行 `npm run fixture` 启动资料服务，默认监听 127.0.0.1:4176，可用 PARTNER_PORT 改端口。资料端仅供本地联调。

GET /__partner 返回当前资料时点、UTC 时钟和可用时点。POST /__partner/scene 接收含字符串 scene 的 JSON，切换后开始的请求从新资料读取。可用时点为 spring、advanceRoster、peopleArrived、rosterComplete、corrected。同一进程复制或切换资料不会替业务接入方保管状态。fixtures/partner.json 包含源数据与接口应答。

## 任用与排班来源
人事的 SCIM Users 用 id 标识任用，externalId 标识人员，meta.version 表示该任用人事观察的版本。人事事件 GET /scim/events 以自己的全流 seq 排序，replace 提供变更后的完整资源。GET /people/proofs 的签名凭据证明出示者身份与登记用途。
排班的 through 属于单个站点，不能与人事序号相互比较。快照的 complete 指该站点在声明水位的当前清册覆盖完整。增量中的 end 和 upsert 指向同一站点、任用和岗位的变更，清册 from 起含、until 止不含。GET /checkins 保存一次已经办理的签到。
