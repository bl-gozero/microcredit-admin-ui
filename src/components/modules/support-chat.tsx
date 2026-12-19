import { computed, defineComponent, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Headphones, MessageSquare, RefreshCw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { apiData, canOperatePage, canViewPage } from '@/lib/admin-auth'
import { apiURL } from '@/lib/api-url'
import { formatAdminTime } from '@/lib/admin-time'

type Chat = {id:number;userId:number;applicationId?:number;applicationCode?:string;agentId:number|null;agentOnline:boolean;status:string;updatedAt:string;unread:number}
type Message = {id:number;sender:'user'|'admin';body:string;createdAt:string}
type ChatList = {items:Chat[];hasMore:boolean;accountId:number}
type MessageList = {items:Message[];hasMore:boolean;status:string;agentId:number|null}
const prefix='support/chat'
const conversations=prefix+'/conversations'
const statusText:Record<string,string>={waiting:'待接待',active:'接待中',closed:'已结束'}
const statusTone:Record<string,string>={
  waiting:'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  active:'bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200',
  closed:'bg-muted text-muted-foreground',
}
function ChatStatus({status}:{status:string}) {
  return <span class={['inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium',statusTone[status]]}>{statusText[status]}</span>
}

export const SupportChat = defineComponent({
  setup() {
    const chats=ref<Chat[]>([])
    const group=ref<'open'|'closed'>('open')
    const selected=ref<number|null>(null)
    const visibleChats=computed(()=>chats.value.filter(chat=>matchesGroup(chat)))
    const current=computed(()=>visibleChats.value.find(chat=>chat.id===selected.value))
    const messages=ref<Message[]>([])
    const online=ref(false)
    const actor=ref(0)
    const error=ref('')
    const working=ref(false)
    const loadingMessages=ref(false)
    const firstLoad=ref(true)
    const older=ref(false)
    const moreChats=ref(false)
    const listCursor=ref(0)
    const loadingList=ref(false)
    const draft=ref('')
    const stream=ref<HTMLElement|null>(null)
    const canWrite=computed(()=>canOperatePage('/support'))
    const canReply=computed(()=>canWrite.value && current.value?.status==='active' && current.value.agentId===actor.value)
    let active=false
    let reconnect:ReturnType<typeof setTimeout>|undefined
    let fallback:ReturnType<typeof setInterval>|undefined
    let heartbeat:ReturnType<typeof setInterval>|undefined
    let socket:WebSocket|undefined
    let pendingSync=false
    let syncing:Promise<void>|undefined
    let selectionVersion=0
    let listVersion=0
    let lastRead=0
    let retryMessage:{body:string;requestId:string}|undefined

    function report(cause:unknown) { error.value=cause instanceof Error?cause.message:'客服请求失败，请重试' }

    function matchesGroup(chat:Chat) {
      return group.value==='closed'?chat.status==='closed':chat.status==='waiting'||chat.status==='active'
    }

    async function loadChats(before=0) {
      if(loadingList.value) return
      const version=listVersion
      const query=conversations+'?status='+group.value
      const items=before?[...chats.value]:[]
      const loadedThrough=listCursor.value
      loadingList.value=true
      try {
        let cursor=before
        let found=false
        let result:ChatList
        do {
          result=await apiData<ChatList>(query+(cursor?'&before='+cursor:''))
          if(version!==listVersion) return
          const matching=result.items.filter(matchesGroup)
          items.push(...matching)
          found ||= matching.length>0
          cursor=result.items.at(-1)?.id??0
        } while(result.hasMore && cursor>0 && (!found||(!before && loadedThrough>0 && cursor>loadedThrough)))
        actor.value=result.accountId
        chats.value=items
        moreChats.value=result.hasMore
        listCursor.value=cursor
        if(selected.value&&!current.value) clearSelection()
      } catch(cause) {
        if(version===listVersion) report(cause)
      } finally {
        if(version===listVersion){firstLoad.value=false;loadingList.value=false}
      }
    }

    function changeGroup(next:'open'|'closed') {
      if(next===group.value || working.value) return
      listVersion++
      group.value=next
      clearSelection()
      chats.value=[]
      listCursor.value=0
      moreChats.value=false
      firstLoad.value=true
      loadingList.value=false
      error.value=''
      void sync()
    }

    async function loadMessages(id:number, mode:'latest'|'after'|'older') {
      const version=selectionVersion
      let cursor=mode==='older'?messages.value[0]?.id:mode==='after'?messages.value.at(-1)?.id:0
      if(mode==='older' && !cursor) return
      let more=false
      do {
        const query=cursor?'?'+(mode==='older'?'before':'after')+'='+cursor:''
        const result:MessageList=await apiData(conversations+'/'+id+'/messages'+query)
        if(version!==selectionVersion) return
        const chat=current.value
        if(chat) {chat.status=result.status;chat.agentId=result.agentId}
        const merged=new Map(messages.value.map(message=>[message.id,message]))
        for(const message of result.items) merged.set(message.id,message)
        messages.value=[...merged.values()].sort((a,b)=>a.id-b.id)
        if(mode==='older'||!cursor) older.value=result.hasMore
        more=mode==='after' && !!cursor && result.hasMore && result.items.length>0
        cursor=result.items.at(-1)?.id
        if(mode!=='older' && result.items.length) {
          await nextTick()
          if(version!==selectionVersion) return
          if(stream.value) stream.value.scrollTop=stream.value.scrollHeight
        }
      } while(more)
      const newest=messages.value.at(-1)?.id??0
      if(canReply.value && newest>lastRead && version===selectionVersion) {
        await apiData(conversations+'/'+id+'/read','POST',{through:newest})
        if(version===selectionVersion) lastRead=newest
      }
    }

    function sync() {
      if(!active) return
      if(syncing) {pendingSync=true;return syncing}
      syncing=(async()=>{
        await loadChats()
        if(selected.value) await loadMessages(selected.value,'after')
      })().catch(report).finally(()=>{
        syncing=undefined
        if(pendingSync){pendingSync=false;void sync()}
      })
      return syncing
    }

    function clearSelection() {
      selectionVersion++
      selected.value=null
      messages.value=[]
      draft.value=''
      error.value=''
      lastRead=0
      older.value=false
      retryMessage=undefined
      loadingMessages.value=false
    }

    async function select(id:number) {
      clearSelection()
      selected.value=id
      const version=selectionVersion
      loadingMessages.value=true
      try {await loadMessages(id,'latest')} catch(cause) {if(version===selectionVersion) report(cause)} finally {if(version===selectionVersion) loadingMessages.value=false}
    }

    async function perform(action:()=>Promise<unknown>) {
      if(working.value) return
      error.value=''
      working.value=true
      try {await action();await sync()} catch(cause) {report(cause)} finally {working.value=false}
    }

    function send() {
      const id=selected.value,body=draft.value.trim()
      if(!canReply.value||!id||!body||working.value) return
      if(retryMessage?.body!==body) {
        const random=crypto.getRandomValues(new Uint8Array(16))
        retryMessage={body,requestId:Array.from(random,byte=>byte.toString(16).padStart(2,'0')).join('')}
      }
      return perform(async()=>{
        await apiData(conversations+'/'+id+'/messages','POST',retryMessage)
        if(draft.value.trim()===body) draft.value=''
        retryMessage=undefined
      })
    }

    function presence(value:boolean) {
      return perform(async()=>{
        await apiData(prefix+'/presence','PUT',{online:value})
        online.value=value
        clearInterval(heartbeat)
        if(value) heartbeat=setInterval(()=>{
          void apiData(prefix+'/presence','PUT',{online:true}).catch(cause=>{
            online.value=false
            clearInterval(heartbeat)
            report(cause)
          })
        },25000)
      })
    }

    async function connect() {
      if(!active) return
      function retry() {
        if(!active) return
        clearTimeout(reconnect)
        reconnect=setTimeout(()=>void connect(),2500)
      }
      try {
        const {ticket}=await apiData<{ticket:string}>(prefix+'/socket-ticket')
        if(!active) return
        const url=new URL(apiURL('public/support/socket'),window.location.href)
        url.protocol=url.protocol==='https:'?'wss:':'ws:'
        const next=new WebSocket(url,['fund-support','ticket.'+ticket])
        socket=next
        next.onopen=()=>{void sync()}
        next.onmessage=()=>{void sync()}
        next.onclose=retry
        next.onerror=()=>next.close()
      } catch {retry()}
    }
    onMounted(()=>{
      active=true
      void sync()
      void connect()
      fallback=setInterval(()=>void sync(),10000)
    })
    onUnmounted(()=>{
      active=false
      selectionVersion++
      clearTimeout(reconnect)
      clearInterval(fallback)
      clearInterval(heartbeat)
      socket?.close()
      if(online.value) void apiData(prefix+'/presence','PUT',{online:false}).catch(()=>{})
    })

    return ()=>{
      const chat=current.value
      return <section class="grid gap-4" aria-label="在线会话">
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div class="flex items-center gap-3">
            <span class="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Headphones class="size-5" aria-hidden="true" /></span>
            <div class="grid gap-1">
              <span class="text-sm font-semibold">在线会话</span>
              <span class="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
                <span aria-hidden="true" class={['size-2 rounded-full',online.value?'bg-emerald-500':'bg-slate-400']} />接待状态 {online.value?'在线':'离线'}
              </span>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={()=>{error.value='';void sync()}}><RefreshCw class="size-4" aria-hidden="true" />刷新会话</Button>
            {canWrite.value&&<Button variant={online.value?'outline':'default'} size="sm" disabled={working.value} onClick={()=>presence(!online.value)}>{online.value?'设为离线':'开始接待'}</Button>}
          </div>
        </div>
        {error.value&&<p class="text-sm text-destructive" role="alert">{error.value}</p>}
        <div class="grid min-w-0 gap-4 lg:grid-cols-[272px_minmax(0,1fr)]">
          <div class="min-w-0 overflow-hidden rounded-xl border bg-card" aria-label="会话列表">
            <div class="border-b px-4 py-3 text-sm font-semibold">会话列表</div>
            <div class="grid grid-cols-2 gap-1 border-b p-2" role="group" aria-label="会话状态">
              <Button size="sm" variant={group.value==='open'?'secondary':'ghost'} aria-pressed={group.value==='open'} disabled={working.value} onClick={()=>changeGroup('open')}>进行中</Button>
              <Button size="sm" variant={group.value==='closed'?'secondary':'ghost'} aria-pressed={group.value==='closed'} disabled={working.value} onClick={()=>changeGroup('closed')}>已结束</Button>
            </div>
            <div class="grid max-h-56 content-start gap-1.5 overflow-auto p-2 lg:max-h-[65vh]">
              {firstLoad.value&&<p class="p-4 text-center text-sm text-muted-foreground">正在加载会话</p>}
              {!firstLoad.value&&!error.value&&!chats.value.length&&<p class="p-6 text-center text-sm text-muted-foreground">暂无会话</p>}
              {visibleChats.value.map(item=><button key={item.id} type="button" aria-pressed={selected.value===item.id} disabled={working.value||loadingMessages.value}
                class={['flex w-full min-w-0 items-start justify-between gap-2 rounded-lg border border-transparent p-3 text-left text-sm transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary',selected.value===item.id?'border-primary/25 bg-primary/10':'']}
                onClick={()=>void select(item.id)}>
                <span class="grid min-w-0 gap-1.5">
                  <span class="font-medium">会话 #{item.id} · {item.userId<0 ? '游客' : '用户 '+item.userId}</span>
                  <span class="flex flex-wrap items-center gap-1.5"><ChatStatus status={item.status} />{item.applicationCode&&<span class="min-w-0 break-all text-xs text-muted-foreground">{item.applicationCode}</span>}</span>
                </span>
                {item.unread>0&&<span class="min-w-5 shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-center text-xs leading-4 text-primary-foreground" aria-label={item.unread+' 条未读'}>{item.unread>99?'99+':item.unread}</span>}
              </button>)}
              {moreChats.value&&<Button variant="ghost" size="sm" disabled={loadingList.value||working.value} onClick={()=>void loadChats(listCursor.value)}>加载更多</Button>}
            </div>
          </div>
          <div class="min-w-0 overflow-hidden rounded-xl border bg-card">
            {chat?<div class="grid">
              <div class="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                <div class="grid min-w-0 gap-2 text-sm">
                  <div class="flex flex-wrap items-center gap-2"><strong>会话 #{chat.id}</strong><ChatStatus status={chat.status} /></div>
                  <div class="flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-xs">
                    {chat.userId>0&&canViewPage('/users')&&<RouterLink class="text-primary hover:underline" to={'/users/'+chat.userId}>用户详情</RouterLink>}
                    {chat.applicationCode&&canViewPage('/applications')&&<RouterLink class="break-all text-primary hover:underline" to={{path:'/applications',query:{search:chat.applicationCode}}}>订单 {chat.applicationCode}</RouterLink>}
                  </div>
                </div>
                {canWrite.value && chat.status!=='closed' && !canReply.value && (!chat.agentOnline||chat.status==='waiting') &&
                  <Button disabled={working.value||!online.value} onClick={()=>perform(()=>apiData(conversations+'/'+chat.id+'/take','POST',{}))}>接待会话</Button>}
                {canReply.value&&<Button variant="outline" disabled={working.value} onClick={()=>perform(async()=>{
                  await apiData(conversations+'/'+chat.id+'/close','POST',{})
                  listVersion++
                  loadingList.value=false
                  chats.value=chats.value.filter(item=>item.id!==chat.id)
                  clearSelection()
                })}>结束会话</Button>}
              </div>
              <div ref={stream} class="grid h-[42vh] min-h-52 min-w-0 content-start gap-3 overflow-auto overscroll-contain bg-muted/30 p-4 sm:h-[48vh]" aria-label="聊天记录">
                {older.value&&<Button variant="ghost" onClick={()=>void loadMessages(chat.id,'older').catch(report)}>加载更早消息</Button>}
                {loadingMessages.value&&<p class="text-sm text-muted-foreground">正在加载消息</p>}
                {!loadingMessages.value&&!messages.value.length&&<p class="py-8 text-center text-sm text-muted-foreground">暂无消息</p>}
                {messages.value.map(item=><div key={item.id} class={['grid w-fit min-w-0 max-w-[86%] gap-1.5 border px-3 py-2.5 text-sm leading-relaxed sm:max-w-[76%]',item.sender==='admin'?'justify-self-end rounded-2xl rounded-br-sm border-primary/15 bg-primary/10':'justify-self-start rounded-2xl rounded-bl-sm bg-card']}>
                  <span class="whitespace-pre-wrap [overflow-wrap:anywhere]">{item.body}</span>
                  <span class={['text-xs text-muted-foreground',item.sender==='admin'?'text-right':'']}>{formatAdminTime(item.createdAt)}</span>
                </div>)}
              </div>
              {canReply.value&&<div class="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t p-4">
                <Textarea class="min-w-0" rows={2} autosize={{minRows:2,maxRows:4}} resize="none" value={draft.value} maxlength={1000} placeholder="输入回复" aria-label="输入回复" onValueChange={(value:string)=>{draft.value=value}}/>
                <Button class="min-w-16" disabled={working.value||!draft.value.trim()} onClick={send}>发送</Button>
              </div>}
            </div>:<div class="grid min-h-52 place-content-center justify-items-center gap-3 p-5 text-center text-sm text-muted-foreground sm:min-h-80">
              <span class="grid size-12 place-items-center rounded-2xl bg-muted"><MessageSquare class="size-5" aria-hidden="true" /></span>
              <p>选择一条会话查看消息</p>
            </div>}
          </div>
        </div>
      </section>
    }
  },
})
