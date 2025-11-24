import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { VideoNodeView } from './video-node-view'

export interface VideoOptions {
  allowBase64: boolean,
  HTMLAttributes: Record<string, any>,
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    video: {
      /**
       * Set a video node
       */
      setVideo: (options: { src: string }) => ReturnType,
    }
  }
}

export const Video = Node.create<VideoOptions>({
  name: 'video',

  addOptions() {
    return {
      allowBase64: false,
      HTMLAttributes: {
        controls: true,
        class: 'rounded-lg',
      },
    }
  },

  group: 'block',

  draggable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      width: {
        default: '100%',
        renderHTML: attributes => {
          if (!attributes.width) {
            return {}
          }
          return {
            width: attributes.width,
            style: `width: ${attributes.width}px`,
          }
        },
        parseHTML: element => element.getAttribute('width'),
      },
      height: {
        default: null,
        renderHTML: attributes => {
          if (!attributes.height) {
            return {}
          }
          return {
            height: attributes.height,
            style: `height: ${attributes.height}px`,
          }
        },
        parseHTML: element => element.getAttribute('height'),
      },
      display: {
        default: 'block',
        renderHTML: attributes => {
          if (!attributes.display) {
            return {}
          }
          return {
            'data-display': attributes.display,
            style: attributes.display === 'block' ? 'display: block;' : 'display: inline-block; vertical-align: bottom;',
          }
        },
        parseHTML: element => element.getAttribute('data-display'),
      },
      align: {
        default: 'center',
        renderHTML: attributes => {
          if (!attributes.align) {
            return {}
          }
          
          if (attributes.display === 'inline') {
            if (attributes.align === 'left') {
              return {
                'data-align': 'left',
                style: 'float: left; margin-right: 1rem; margin-bottom: 0.5rem;',
              }
            }
            if (attributes.align === 'right') {
              return {
                'data-align': 'right',
                style: 'float: right; margin-left: 1rem; margin-bottom: 0.5rem;',
              }
            }
          }

          return {
            'data-align': attributes.align,
            style: `text-align: ${attributes.align};`,
          }
        },
        parseHTML: element => element.getAttribute('data-align'),
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'video',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'video',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        controls: 'true',
        preload: 'metadata',
      }),
    ]
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoNodeView)
  },

  addCommands() {
    return {
      setVideo: options => ({ commands }) => {
        return commands.insertContent({
          type: this.name,
          attrs: options,
        })
      },
    }
  },
})
