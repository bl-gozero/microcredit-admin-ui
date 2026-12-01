import 'vue'

declare module 'vue' {
  interface ComponentCustomProps {
    // TSX wrappers forward native attributes and listeners to their rendered element.
    [attribute: string]: unknown
  }
}
