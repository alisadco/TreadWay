// 225/65R17, P225/65R17, 225 65 17 and 2256517 all become 2256517, also while only part of it is typed
const SIZE = /(?<!\d)(?:\bp)?(\d{3})[\s/-]*(\d{1,2})(?:[\s/-]*(?:(?:z?rf?)?[\s-]*(\d{1,2}(?:\.5)?)|z?rf?(?![a-z])))?(?!\d)/g
const joinSizes = (text) => text.replace(SIZE, (_, width, ratio, rim = '') => width + ratio + rim)
const hasWords = (text, query) => query.split(/\s+/).every((word) => text.includes(word))

/** The items whose name has every word of the search, with tire sizes written any way. */
export default function findStock(items, search) {
  const query = search.toLowerCase().trim().replace(/[/-]+$/, '')
  return items.filter((item) => {
    const name = item.name.toLowerCase()
    return hasWords(name, query) || hasWords(joinSizes(name), joinSizes(query))
  })
}
