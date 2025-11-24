import Image from '@tiptap/extension-image'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { ImageNodeView } from './image-node-view'

export const ImageExtension = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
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
        default: 'inline',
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
        default: null,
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

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView)
  },
})
