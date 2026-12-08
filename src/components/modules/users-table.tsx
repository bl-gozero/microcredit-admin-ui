import { defineComponent } from 'vue'
import Link from '@/lib/link'
import { Button } from '@/components/ui/button'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { countryLabel, countryOptions, users, type User } from '@/lib/page-data'

import { money } from '@/lib/format'

const columns: Column<User>[] = [
  { key: 'id', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'name', header: '真实姓名', render: (r) => <span class="font-medium">{r.name}</span> },
  { key: 'phone', header: '手机号码', render: (r) => <span class="tabular-nums">{r.phone}</span> },
  { key: 'registeredAt', header: '注册时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.registeredAt}</span> },
  { key: 'country', header: '所在国家', render: r => countryLabel(r.country) },
  { key: 'creditDevice', header: '手机型号' },
  { key: 'initialCreditMinor', header: '初始额度', render: r => r.initialCreditMinor === null ? '—' : money(r.initialCreditMinor / 100) },
  { key: 'creditIncreaseMinor', header: '累计提额', render: r => money(r.creditIncreaseMinor / 100) },
  { key: 'certStatus', header: '身份认证', render: (r) => <StatusBadge status={r.certStatus} /> },
  { key: 'loanStatus', header: '贷款状态', render: (r) => <StatusBadge status={r.loanStatus} /> },
  { key: 'accountStatus', header: '账户状态', render: (r) => <StatusBadge status={r.accountStatus} /> },
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: (r) => (
      <Button variant="link" size="sm" class="h-auto p-0" nativeButton={false} render={<Link href={`/users/${r.id}`} />}>
        查看详情
      </Button>
    ),
  },
]

export const UsersTable = defineComponent({
  name: "UsersTable",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <DataTable userSearchResource="users"
          columns={columns}
          data={users}
          rowKey="id"
          exportName="用户列表"
          searchKeys={['name']}
          searchPlaceholder="真实姓名"
          filters={[
            { key: 'certStatus', label: '认证', options: ['未认证', '待审核', '人工复核', '待重新提交', '已认证', '认证失败'] },
            { key: 'loanStatus', label: '贷款', options: ['无贷款', '审核中', '还款中', '已逾期', '已结清'] },
            { key: 'accountStatus', label: '账户', options: ['正常', '受限', '已注销'] },
            { key: 'country', label: '国家', options: countryOptions.value },
          ]}
        />
      )
    }
  },
})
