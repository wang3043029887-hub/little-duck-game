import {save} from '../world.js'
import {outfit} from '../wardrobe.mjs'
import {getBook} from '../outing.mjs'
import {accessories} from '../outfit.js'

// Only mount purchased, equipped accessories. A fresh save keeps the original model.
export function dressPlayer(model) {
  const book = getBook()
  if (outfit(save, book).length) accessories(model).apply(book)
}
