import { defineComponent, onUnmounted, ref, shallowReactive, watch, type PropType } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { loadVerificationPhoto } from '@/lib/admin-auth'

export type PhotoKind = 'front' | 'back' | 'selfie'
const slots = [['front', '证件正面'], ['back', '证件背面'], ['selfie', '手持证件照']] as const
type Photo = { url?: string; error?: string }

export const VerificationPhotos = defineComponent({
  props: {
    id: { type: String, required: true },
    kinds: { type: Array as PropType<PhotoKind[]>, required: true },
    documentType: String,
  },
  setup(props) {
    const photos = shallowReactive<Partial<Record<PhotoKind, Photo>>>({})
    const preview = ref<PhotoKind | null>(null)
    let generation = 0
    function clear() {
      preview.value = null
      generation++
      for (const [kind] of slots) {
        const url = photos[kind]?.url
        if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
        delete photos[kind]
      }
    }
    async function load(kind: PhotoKind) {
      const current = generation
      photos[kind] = {}
      try {
        const file = await loadVerificationPhoto(props.id, kind)
        if (current === generation) photos[kind] = { url: typeof file === 'string' ? file : URL.createObjectURL(file) }
      } catch (error) {
        if (current === generation) photos[kind] = { error: error instanceof Error ? error.message : '照片加载失败' }
      }
    }
    watch(() => [props.id, props.kinds.join(',')], () => {
      clear()
      for (const kind of props.kinds) void load(kind)
    }, { immediate: true })
    onUnmounted(clear)
    return () => (
      <div class="flex flex-wrap gap-3">
        {slots.filter(([kind]) => kind !== 'back' || props.documentType !== '护照' || props.kinds.includes(kind)).map(([kind, label]) => {
          const title = props.documentType === '护照' && kind === 'front' ? '护照资料页' : label
          const photo = photos[kind]
          return <figure key={kind} class="w-36 max-w-full space-y-2">
            {photo?.url
              ? <Dialog open={preview.value === kind} onOpenChange={(open: boolean) => { preview.value = open ? kind : null }}>
                  <DialogTrigger render={<button type="button" class="block w-full cursor-zoom-in rounded-md border bg-muted/30 focus-visible:ring-2"
                    aria-label={`放大查看${title}`} />}>
                    <img src={photo.url} referrerpolicy="no-referrer" alt={title} class="aspect-[4/3] w-full rounded-md object-contain" />
                  </DialogTrigger>
                  <DialogContent class="z-[60] max-w-4xl">
                    <DialogHeader>
                      <DialogTitle>{title}</DialogTitle>
                      <DialogDescription><span class="sr-only">证件照片预览</span></DialogDescription>
                    </DialogHeader>
                    <img src={photo.url} referrerpolicy="no-referrer" alt={title} class="mx-auto max-h-[72dvh] w-full object-contain" />
                  </DialogContent>
                </Dialog>
              : <div class="flex min-h-27 flex-col items-center justify-center gap-2 rounded-md border border-dashed p-2 text-center text-sm text-muted-foreground">
                  <span role={photo?.error ? 'alert' : 'status'}>{!props.kinds.includes(kind) ? '未上传' : photo?.error || '正在加载照片'}</span>
                  {photo?.error && <Button variant="outline" size="sm" onClick={() => void load(kind)}>重试</Button>}
                </div>}
            <figcaption class="text-xs">{title}</figcaption>
          </figure>
        })}
      </div>
    )
  },
})
