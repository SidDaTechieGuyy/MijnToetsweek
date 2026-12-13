import { useEffect, useRef, type DragEvent } from 'react'

type Move = (id: string, date: string, before?: string) => void

// Keep the native drag image and edge scrolling. Only commit to React on drop.
export function usePlannerDrag(move: Move) {
  const source = useRef<HTMLElement | null>(null)
  const day = useRef<HTMLElement | null>(null)
  const marker = useRef<HTMLElement | null>(null)
  const frame = useRef(0)

  function clearTarget() {
    cancelAnimationFrame(frame.current)
    day.current?.classList.remove('drag-target')
    marker.current?.removeAttribute('data-insert')
    day.current = marker.current = null
  }

  function finish() {
    clearTarget()
    source.current?.classList.remove('dragging')
    source.current = null
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function locate(target: Element, y: number) {
    const zone = target.closest<HTMLElement>('[data-drop-date]')
    const card = target.closest<HTMLElement>('[data-entry-id]')
    if (!zone || card === source.current) return null
    const rect = card?.getBoundingClientRect()
    const after = rect && y > rect.top + rect.height / 2
    return {zone, card, edge: after ? 'after' : 'before'}
  }

  return {
    onDragStart(event: DragEvent<HTMLElement>) {
      const card = (event.target as Element).closest<HTMLElement>('[data-entry-id]')
      if (!card) return
      source.current = card
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', card.dataset.entryId!)
      requestAnimationFrame(() => { if (source.current === card) card.classList.add('dragging') })
    },
    onDragOver(event: DragEvent<HTMLElement>) {
      if (!source.current) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      const target = event.target as Element
      const y = event.clientY
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => {
        const hit = locate(target, y)
        if (!hit) return clearTarget()
        if (day.current !== hit.zone) {
          day.current?.classList.remove('drag-target')
          day.current = hit.zone
          hit.zone.classList.add('drag-target')
        }
        if (marker.current !== hit.card) {
          marker.current?.removeAttribute('data-insert')
          marker.current = hit.card
        }
        if (hit.card && hit.card.dataset.insert !== hit.edge) hit.card.dataset.insert = hit.edge
      })
    },
    onDragLeave(event: DragEvent<HTMLElement>) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) clearTarget()
    },
    onDragEnd: finish,
    onDrop(event: DragEvent<HTMLElement>) {
      const id = source.current?.dataset.entryId
      if (!id) return
      event.preventDefault()
      const hit = locate(event.target as Element, event.clientY)
      finish()
      if (!hit) return
      const cards = Array.from(hit.zone.querySelectorAll<HTMLElement>('[data-entry-id]'))
      const before = hit.edge === 'after' && hit.card ? cards[cards.indexOf(hit.card)+1] : hit.card
      if (before?.dataset.entryId !== id) move(id, hit.zone.dataset.dropDate!, before?.dataset.entryId)
    },
  }
}
