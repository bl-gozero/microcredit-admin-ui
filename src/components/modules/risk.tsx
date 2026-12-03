import { defineComponent, reactive, shallowRef } from 'vue'
import { canOperatePage } from '@/lib/admin-auth'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { confirmChange, riskRules, riskWarnings, runRecordAction, setRiskRuleStatus } from '@/lib/page-data'
import { RiskRuleDialog } from './risk-rule-dialog'

type Rule = (typeof riskRules)[number]
type Warning = (typeof riskWarnings)[number]

export const RiskModule = defineComponent({
  name: "RiskModule",
  inheritAttrs: false,
  setup() {
    const rulesState = shallowRef(riskRules)
    const warningsState = shallowRef(riskWarnings)
    const pendingStatus = reactive(new Set<number>())

    async function changeStatus(event:MouseEvent, rule:Rule) {
      event.preventDefault()
      if (!canOperatePage() || pendingStatus.has(rule.recordId)) return
      pendingStatus.add(rule.recordId)
      try {
        await confirmChange(reason=>setRiskRuleStatus(rule.recordId,!rule.enabled,reason))
      } finally {
        pendingStatus.delete(rule.recordId)
      }
    }

    return () => {
      const rules = rulesState.value
      const warnings = warningsState.value

      const ruleCols: Column<Rule>[] = [
        { key: 'id', header: '规则编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '规则名称', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'desc', header: '触发条件', render: (r) => <span class="text-muted-foreground">{r.desc}</span> },
        { key: 'action', header: '命中动作', render: (r) => <StatusBadge status={r.action} /> },
        { key: 'hits', header: '近30天命中', className: 'text-right', render: (r) => <span class="tabular-nums">{r.hits}</span> },
        {
          key: 'enabled',
          header: '启用',
          render: (r) => (
            <Switch
              checked={r.enabled}
              disabled={!canOperatePage() || pendingStatus.has(r.recordId)}
              aria-label={`启用规则 ${r.name}`}
              onClick={(event:MouseEvent)=>changeStatus(event,r)}
            />
          ),
        },
        ...(canOperatePage()?[{
          key:'actions',header:'操作',className:'text-right',
          render:(r:Rule)=><div class="flex justify-end gap-3">
            <RiskRuleDialog rule={r}/>
            <ActionDialog trigger={<Button variant="link" size="sm" class="h-auto p-0 text-destructive">删除</Button>}
              title={`删除规则「${r.name}」`} description="删除后规则将从列表隐藏，历史预警和审计记录仍可查询。"
              requireReason destructive confirmLabel="确认删除" onConfirm={(reason:string)=>runRecordAction('risk',r.recordId,'archive',reason)}/>
          </div>,
        }]:[]),
      ]

      const warnCols: Column<Warning>[] = [
        { key: 'id', header: '预警编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'rule', header: '命中规则' },
        { key: 'level', header: '风险等级', render: (r) => <StatusBadge status={`${r.level}风险`} /> },
        { key: 'time', header: '触发时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.time}</span> },
        { key: 'status', header: '处理状态', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'actions',
          header: '人工复核',
          className: 'text-right',
          render: (r) =>
            ['待复核', '复核中'].includes(r.status) ? (
              <div class="flex justify-end gap-3">
                <ActionDialog
                  trigger={
                    <Button variant="link" size="sm" class="h-auto p-0">
                      放行
                    </Button>
                  }
                  title="复核放行"
                  requireReason
                  reasonLabel="复核意见"
                  onConfirm={(reason:string) => runRecordAction('risk',r.id,'resolve',reason,{status:'allowed'})}
                />
                <ActionDialog
                  trigger={
                    <Button variant="link" size="sm" class="h-auto p-0 text-destructive">
                      拒绝
                    </Button>
                  }
                  title="复核拒绝"
                  requireReason
                  reasonLabel="拒绝原因"
                  destructive
                  onConfirm={(reason:string) => runRecordAction('risk',r.id,'resolve',reason,{status:'rejected'})}
                />
              </div>
            ) : (
              <span class="text-xs text-muted-foreground">已处理</span>
            ),
        },
      ]

      return (
        <Tabs defaultValue="rules">
          <TabsList>
            <TabsTrigger value="rules">风险规则</TabsTrigger>
            <TabsTrigger value="warnings">风险预警 / 人工复核</TabsTrigger>
          </TabsList>
          <TabsContent value="rules">
            <DataTable columns={ruleCols} data={rules} rowKey="id" exportName="风险规则" numericSearchKey="id" searchKeys={['name']} toolbar={canOperatePage()?<RiskRuleDialog/>:undefined} />
          </TabsContent>
          <TabsContent value="warnings">
            <DataTable
              columns={warnCols}
              data={warnings}
              rowKey="id"
              exportName="风险预警" userSearchResource="risk"
              numericSearchKey="id"
              searchKeys={['id', 'userId']}
              filters={[
                { key: 'level', label: '等级', options: ['高', '中', '低'] },
                { key: 'status', label: '状态', options: ['待复核', '复核中', '已放行', '已拒绝'] },
              ]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
