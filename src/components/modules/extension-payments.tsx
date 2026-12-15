import { InfoGrid } from '@/components/admin/shared'
import { formatAdminTime, formatAdminUnixSeconds } from '@/lib/admin-time'
import { currencyDigits } from '@/lib/page-data'

export type ExtensionPayment = {
  extensionNumber:number; paidAt:string; currency:string; dueUnix:number; nextDueUnix:number
  interestMinor:number; serviceMinor:number; auditMinor:number; overdueMinor:number; penaltyMinor:number; totalMinor:number
}

export function extensionPayments(items:ExtensionPayment[]) {
  return <section class="flex flex-col gap-3">
    <h3 class="text-sm font-semibold">展期记录（{items.length} 次）</h3>
    {items.length===0 && <p class="text-sm text-muted-foreground">暂无展期记录</p>}
    {items.map(item=>{
      const amount=(minor:number)=>new Intl.NumberFormat('zh-CN',{
        maximumFractionDigits:currencyDigits(item.currency),
        minimumFractionDigits:currencyDigits(item.currency),
      }).format(minor/10**currencyDigits(item.currency))+(item.currency==='PKR'?'':' '+item.currency)
      return <div key={item.extensionNumber} class="rounded-md border p-3">
        <h4 class="mb-2 text-sm font-semibold">第 {item.extensionNumber} 次展期</h4>
        <InfoGrid items={[
          {label:'支付时间',value:formatAdminTime(item.paidAt)},
          {label:'实付金额',value:amount(item.totalMinor)},
          {label:'原到期时间',value:formatAdminUnixSeconds(item.dueUnix)},
          {label:'新到期时间',value:formatAdminUnixSeconds(item.nextDueUnix)},
          {label:'利息',value:amount(item.interestMinor)},
          {label:'服务费',value:amount(item.serviceMinor)},
          {label:'审计费',value:amount(item.auditMinor)},
          {label:'罚息',value:amount(item.overdueMinor)},
          {label:'违约金',value:amount(item.penaltyMinor)},
        ]}/>
      </div>
    })}
  </section>
}
