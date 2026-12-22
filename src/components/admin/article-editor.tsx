import { defineComponent, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { createEditor, createToolbar, DomEditor, i18nChangeLanguage, SlateEditor, type IDomEditor, type SlateDescendant, type SlateRange } from '@wangeditor/editor'
import '@wangeditor/editor/dist/css/style.css'
import { apiData } from '@/lib/admin-auth'
import { apiURL } from '@/lib/api-url'
import { Button } from '@/components/ui/button'
import './article-editor.css'

type ArticleRun = {
  text: string
  bold?: boolean
  italic?: boolean
  fontSize?: string
  color?: string
  bgColor?: string
  link?: string
}
export type ArticleBlock = {
  type: 'paragraph' | 'heading' | 'bold' | 'list' | 'ordered-list' | 'image'
  text?: string
  runs?: ArticleRun[]
  items?: ArticleRun[][]
  start?: number
  url?: string
  imagePath?: string
  alt?: string
}

const adminImageURL = (path: string) => apiURL('admin/articles/images/' + path.slice('article/'.length))
const imageSource = (block: ArticleBlock) => block.imagePath ? adminImageURL(block.imagePath) : block.url

function articleImagePath(source: string) {
  const match = /\/api\/admin\/articles\/images\/([1-9]\d*)$/.exec(source)
  if (!match) return undefined
  const path = 'article/' + match[1]
  return new URL(source, window.location.origin).href === new URL(adminImageURL(path), window.location.origin).href ? path : undefined
}
const blockRuns = (block: ArticleBlock): ArticleRun[] => block.runs ?? [{ text: block.text ?? '', bold: block.type === 'bold' }]
const listItems = (block: ArticleBlock): ArticleRun[][] => block.items ?? (block.text ?? '').split('\n').filter(line => line.trim()).map(text => [{ text }])
const imageLimit = 5 * 1024 * 1024
const imageTypes = ['image/jpeg', 'image/png', 'image/webp']

type ArticleElement = {
  type: string
  children: Array<ArticleRun | ArticleElement>
  src?: string
  url?: string
  alt?: string
  ordered?: boolean
  level?: number
  articleListStart?: number
  articleListGroup?: number
}

function isText(node: ArticleRun | ArticleElement): node is ArticleRun {
  return 'text' in node
}

function isHTTPS(source: string) {
  try {
    const url = new URL(source)
    return source.length <= 1024 && url.protocol === 'https:' && !!url.hostname && !url.username && !url.password
  } catch {
    return false
  }
}

function isArticleLink(source: string) {
  return /^https:\/\/[^\s\\\x00-\x1f\x7f-\x9f]+$/i.test(source) && isHTTPS(source)
    && new TextEncoder().encode(source).length <= 1024
}

function editorRuns(runs: ArticleRun[]): ArticleElement['children'] {
  const children: ArticleElement['children'] = []
  for (const { link, ...run } of runs) {
    if (!link || !isArticleLink(link)) {
      children.push(run)
      continue
    }
    const previous = children.at(-1)
    if (previous && !isText(previous) && previous.type === 'link' && previous.url === link) {
      previous.children.push(run)
    } else {
      children.push({ type: 'link', url: link, children: [run] })
    }
  }
  return children.length ? children : [{ text: '' }]
}

function readRun({ text, bold, italic, fontSize, color, bgColor }: ArticleRun, link?: string): ArticleRun {
  return { text, bold, italic, fontSize, color, bgColor, link }
}

function readRuns(children: ArticleElement['children'], link?: string): ArticleRun[] {
  return children.flatMap(child => {
    if (isText(child)) return child.text ? [readRun(child, link)] : []
    return readRuns(child.children, child.type === 'link' ? child.url : link)
  })
}

function editorDocument(blocks: ArticleBlock[]): SlateDescendant[] {
  const paragraph = (children: ArticleElement['children'] = [{ text: '' }]): ArticleElement => ({ type: 'paragraph', children })
  const nodes = blocks.flatMap((block, index): ArticleElement[] => {
    if (block.type === 'image') return [{
      type: 'paragraph', children: [{ text: '' }, { type: 'image', src: imageSource(block), alt: block.alt, children: [{ text: '' }] }, { text: '' }],
    }]
    if (block.type === 'list' || block.type === 'ordered-list') {
      return listItems(block).map(runs => ({
        type: 'list-item', ordered: block.type === 'ordered-list', level: 0,
        articleListGroup: index + 1, articleListStart: block.start,
        children: editorRuns(runs),
      }))
    }
    const children = editorRuns(blockRuns(block))
    return [block.type === 'heading' ? { type: 'header2', children } : paragraph(children)]
  })
  return (nodes.length ? nodes : [paragraph()]) as SlateDescendant[]
}

function articleBlocks(document: SlateDescendant[]): ArticleBlock[] {
  const blocks: ArticleBlock[] = []
  let list: ArticleBlock | undefined
  let listGroup: number | undefined
  function addImage(node: ArticleElement) {
    const src = node.src ?? ''
    const path = articleImagePath(src)
    if (path || isHTTPS(src)) {
      blocks.push({ type: 'image', ...(path ? { imagePath: path } : { url: src }), ...(node.alt && { alt: node.alt }) })
    }
  }
  function addNode(node: ArticleRun | ArticleElement) {
    if (isText(node)) return
    if (node.type === 'list-item') {
      const type = node.ordered ? 'ordered-list' : 'list'
      if (!list || list.type !== type || (node.articleListGroup !== undefined && node.articleListGroup !== listGroup)) {
        list = { type, items: [], ...(node.ordered && node.articleListStart && { start: node.articleListStart }) }
        listGroup = node.articleListGroup
        blocks.push(list)
      }
      list.items?.push(readRuns(node.children))
      return
    }
    list = undefined
    if (node.type === 'image') {
      addImage(node)
      return
    }
    const type = /^header[1-6]$/.test(node.type) ? 'heading' : 'paragraph'
    let runs: ArticleRun[] = []
    let hasImage = false
    function addChild(child: ArticleRun | ArticleElement) {
      if (isText(child)) {
        if (child.text) runs.push(readRun(child))
      } else if (child.type === 'image') {
        if (runs.length) blocks.push({ type, runs })
        runs = []
        hasImage = true
        addImage(child)
      } else if (child.type === 'link') {
        runs.push(...readRuns(child.children, child.url))
      } else {
        child.children.forEach(addChild)
      }
    }
    node.children.forEach(addChild)
    if (runs.length || !hasImage) blocks.push({ type, runs })
  }
  ;(document as Array<ArticleRun | ArticleElement>).forEach(addNode)
  return blocks
}

function imageWarning(src: string, alt: string, href: string) {
  if (!articleImagePath(src) && !isHTTPS(src)) return '请输入有效的 HTTPS 图片地址'
  if (Array.from(alt || '').length > 160) return '图片说明不能超过 160 字'
  if (href) return '正文图片链接只需填写图片地址'
  return true
}

function updateListNumbers(editor: IDomEditor) {
  let group: number | undefined
  let number: number | undefined
  for (const node of editor.children as ArticleElement[]) {
    if (node.type !== 'list-item' || !node.ordered) {
      group = undefined
      number = undefined
      continue
    }
    if (number === undefined || (node.articleListGroup !== undefined && node.articleListGroup !== group)) {
      number = node.articleListStart ?? 1
      group = node.articleListGroup
    }
    const label = editor.toDOMNode(node).querySelector<HTMLElement>(':scope > [data-w-e-reserve]')
    if (label) label.dataset.articleListNumber = `${number}.`
    number++
  }
}
const previewRuns = (runs: ArticleRun[]) => runs.map((run, index) => {
  const classes = [run.bold && 'font-semibold', run.italic && 'italic']
  const style = { fontSize: run.fontSize, color: run.color, backgroundColor: run.bgColor }
  return run.link && isArticleLink(run.link)
    ? <a key={index} href={run.link} target="_blank" rel="noopener noreferrer" class={[classes, 'text-primary underline']} style={style}>{run.text}</a>
    : <span key={index} class={classes} style={style}>{run.text}</span>
})

export const ArticlePreview = defineComponent({
  props: { blocks: { type: Array as PropType<ArticleBlock[]>, required: true } },
  setup(props) {
    return () => <div class="space-y-3 break-words whitespace-pre-wrap">
      {props.blocks.map((block, index) => {
        if (block.type === 'image') {
          const source = imageSource(block)
          return source && <img key={index} src={source} alt={block.alt ?? ''} referrerpolicy="no-referrer" class="w-full rounded-md" />
        }
        if (block.type === 'heading') return <h3 key={index} class="text-lg font-semibold">{previewRuns(blockRuns(block))}</h3>
        if (block.type === 'list' || block.type === 'ordered-list') {
          const entries = listItems(block).map((runs, item) => <li key={item}>{previewRuns(runs)}</li>)
          return block.type === 'ordered-list'
            ? <ol key={index} start={block.start ?? 1} class="list-decimal space-y-1 pl-6">{entries}</ol>
            : <ul key={index} class="list-disc space-y-1 pl-6">{entries}</ul>
        }
        return <p key={index}>{previewRuns(blockRuns(block))}{!blockRuns(block).some(run => run.text) && <br />}</p>
      })}
    </div>
  },
})



export const ArticleEditor = defineComponent({
  props: { blocks: { type: Array as PropType<ArticleBlock[]>, required: true }, disabled: Boolean },
  emits: ['uploading'],
  setup(props, { emit }) {
    const toolbarHost = ref<HTMLElement>()
    const editorHost = ref<HTMLElement>()
    const uploading = ref(false), error = ref('')
    let editor: IDomEditor | undefined
    let retry: (() => void) | undefined
    let previousDocument = ''
    let listFrame = 0

    function scheduleListNumbers(instance: IDomEditor) {
      cancelAnimationFrame(listFrame)
      listFrame = requestAnimationFrame(() => {
        if (!instance.isDestroyed) updateListNumbers(instance)
      })
    }

    function syncDisabled() {
      if (!editor || editor.isDestroyed) return
      if (props.disabled || uploading.value) editor.disable()
      else editor.enable()
    }

    async function upload(file: File, insert: (source: string, alt: string, href: string) => void, selection?: SlateRange) {
      if (uploading.value || !editor || editor.isDestroyed) return
      retry = undefined
      error.value = ''
      if (file.size > imageLimit || !imageTypes.includes(file.type)) {
        error.value = '请上传不超过 5 MB 的 JPEG、PNG 或 WebP 图片'
        return
      }
      const position = selection ? SlateEditor.rangeRef(editor, selection) : undefined
      uploading.value = true
      emit('uploading', true)
      syncDisabled()
      try {
        const { imagePath } = await apiData<{ imagePath: string }>('articles/images', 'POST', file)
        if (!editor.isDestroyed) {
          editor.enable()
          if (position?.current) editor.select(position.current)
          else editor.restoreSelection()
          insert(adminImageURL(imagePath), '', '')
        }
      } catch (failure) {
        const current = position?.current ?? undefined
        const document = previousDocument
        retry = () => {
          const target = editor?.selection ?? (previousDocument === document ? current : undefined)
          void upload(file, insert, target)
        }
        error.value = failure instanceof Error ? failure.message : '图片上传失败'
      } finally {
        position?.unref()
        uploading.value = false
        emit('uploading', false)
        syncDisabled()
      }
    }

    watch(() => props.disabled, syncDisabled)
    onMounted(() => {
      if (!editorHost.value || !toolbarHost.value) return
      i18nChangeLanguage('zh-CN')
      editor = createEditor({
        selector: editorHost.value, content: editorDocument(props.blocks),
        config: {
          placeholder: '请输入正文',
          readOnly: props.disabled,
          onChange(instance) {
            scheduleListNumbers(instance)
            const document = JSON.stringify(instance.children)
            if (document === previousDocument) return
            previousDocument = document
            props.blocks.splice(0, props.blocks.length, ...articleBlocks(instance.children))
          },
          customAlert(info, type) {
            if (type === 'error' || type === 'warning') error.value = info
          },
          hoverbarKeys: {
            text: { menuKeys: ['bold', 'italic', 'insertLink'] },
            link: { menuKeys: ['editLink', 'unLink'] },
            image: { menuKeys: ['editImage', 'deleteImage'] },
          },
          MENU_CONF: {
            insertLink: { checkLink: (_text: string, url: string) => isArticleLink(url) || '请输入有效的 HTTPS 链接' },
            editLink: { checkLink: (_text: string, url: string) => isArticleLink(url) || '请输入有效的 HTTPS 链接' },
            insertImage: { checkImage: imageWarning },
            editImage: { checkImage: imageWarning },
            uploadImage: {
              maxFileSize: imageLimit, maxNumberOfFiles: 1, allowedFileTypes: imageTypes, base64LimitSize: 0,
              customUpload(file: File, insert: (source: string, alt: string, href: string) => void) {
                return upload(file, insert, editor?.selection ?? undefined)
              },
            },
          },
        },
      })
      previousDocument = JSON.stringify(editor.children)
      scheduleListNumbers(editor)
      createToolbar({
        editor, selector: toolbarHost.value,
        config: {
          toolbarKeys: [
            'header2', 'bold', 'italic', 'fontSize', 'color', 'bgColor', '|', 'insertLink', '|',
            'bulletedList', 'numberedList', '|',
            { key: 'group-article-image', title: '图片', menuKeys: ['insertImage', 'uploadImage'] },
            '|', 'undo', 'redo', 'fullScreen',
          ],
        },
      })
    })
    onBeforeUnmount(() => {
      cancelAnimationFrame(listFrame)
      if (!editor || editor.isDestroyed) return
      if (editor.isFullScreen) editor.unFullScreen()
      // wangEditor 5 removes the listener but can leave a queued selection callback.
      const textarea = DomEditor.getTextarea(editor) as unknown as { onDOMSelectionChange?: { cancel?: () => void } }
      textarea.onDOMSelectionChange?.cancel?.()
      editor.destroy()
    })

    return () => <section class="article-wang-editor min-w-0 space-y-2" aria-label="正文">
      <p class="text-sm font-medium">正文</p>
      <div class="article-wang-shell rounded-md border bg-background">
        <div ref={toolbarHost} class="article-wang-toolbar border-b" />
        <div ref={editorHost} class="article-wang-content" />
      </div>
      {uploading.value && <p role="status" class="text-sm">正在上传图片…</p>}
      {error.value && <p role="alert" class="text-sm text-destructive">{error.value}</p>}
      {error.value && retry && <Button type="button" variant="outline" size="sm" disabled={props.disabled || uploading.value}
        onClick={() => retry?.()}>重试上传</Button>}
    </section>
  },
})
