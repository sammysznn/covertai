import { marked } from 'marked'
import { markedHighlight } from 'marked-highlight'
import { gfmHeadingId } from 'marked-gfm-heading-id'
import DOMPurify from 'dompurify'

type RenderOptions = {
  gfm?: boolean
}

marked.use(
  gfmHeadingId(),
  markedHighlight({
    highlight(code) {
      return code
    },
  }),
)

marked.setOptions({
  breaks: true,
  mangle: false,
  headerIds: true,
})

export const renderMarkdown = (text: string, _options: RenderOptions = {}) => {
  const dirty = marked.parse(text, { async: false }) as string
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    ALLOWED_ATTR: ['class', 'href', 'target', 'rel', 'data-*'],
  })
}
