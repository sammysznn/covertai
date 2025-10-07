import { Fragment, useEffect, useMemo, useState } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { useAtom } from 'jotai'
import { paletteOpenAtom } from '../stores/ui'
import { useSettingsStore } from '../stores/settings'
import { cn } from '../lib/utils'

interface CommandPaletteProps {
  onNewChat: () => void
  onClearChat: () => void
  onOpenSettings: () => void
  onExport: () => void
  onImport: () => void
  onRefreshModels: () => void
  onSelectModel: (model: string) => void
}

interface CommandAction {
  id: string
  label: string
  hint?: string
  keywords?: string[]
  icon?: string
  run: () => void
}

export const CommandPalette = ({
  onNewChat,
  onClearChat,
  onOpenSettings,
  onExport,
  onImport,
  onRefreshModels,
  onSelectModel,
}: CommandPaletteProps) => {
  const [isOpen, setIsOpen] = useAtom(paletteOpenAtom)
  const [query, setQuery] = useState('')
  const models = useSettingsStore((state) => state.models)

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setIsOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [setIsOpen])

  const actions = useMemo<CommandAction[]>(() => {
    const base: CommandAction[] = [
      {
        id: 'new-chat',
        label: 'New chat session',
        hint: '⌘ + N',
        keywords: ['new', 'session', 'chat'],
        run: onNewChat,
      },
      {
        id: 'clear-chat',
        label: 'Clear current chat',
        keywords: ['clear', 'reset'],
        run: onClearChat,
      },
      {
        id: 'open-settings',
        label: 'Open settings',
        hint: '⌘ + ,',
        keywords: ['settings', 'preferences'],
        run: onOpenSettings,
      },
      {
        id: 'export',
        label: 'Export sessions',
        hint: '⌘ + S',
        keywords: ['export', 'backup'],
        run: onExport,
      },
      {
        id: 'import',
        label: 'Import sessions',
        keywords: ['import', 'restore'],
        run: onImport,
      },
      {
        id: 'refresh-models',
        label: 'Refresh model list',
        keywords: ['models', 'refresh', 'reload'],
        run: onRefreshModels,
      },
    ]

    const modelActions: CommandAction[] = models.map((model) => ({
      id: `model-${model}`,
      label: `Switch to ${model}`,
      keywords: ['model', model],
      run: () => onSelectModel(model),
    }))

    return [...base, ...modelActions]
  }, [models, onClearChat, onExport, onImport, onNewChat, onOpenSettings, onRefreshModels, onSelectModel])

  const filtered = actions.filter((action) => {
    if (!query) return true
    const haystack = [action.label, ...(action.keywords ?? [])].join(' ').toLowerCase()
    return haystack.includes(query.toLowerCase())
  })

  return (
    <Transition show={isOpen} as={Fragment}>
      <Dialog onClose={setIsOpen} className="relative z-[100]">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-150"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
        </Transition.Child>

        <div className="fixed inset-0 flex items-start justify-center pt-[15vh]">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-150"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-100"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel className="w-full max-w-xl rounded-2xl border border-white/10 bg-overlay/95 p-4 text-white shadow-[0_0_40px_rgba(0,0,0,0.45)]">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Awaiting directive…"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
              />
              <div className="mt-3 max-h-80 overflow-y-auto rounded-lg border border-white/5 bg-black/30">
                {filtered.length ? (
                  <ul className="divide-y divide-white/5">
                    {filtered.map((action) => (
                      <li key={action.id}>
                        <button
                          onClick={() => {
                            action.run()
                            setIsOpen(false)
                            setQuery('')
                          }}
                          className={cn(
                            'w-full px-4 py-3 text-left text-sm transition',
                            'hover:bg-accent/20 hover:text-accent',
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span>{action.label}</span>
                            {action.hint ? <span className="text-xs text-white/40">{action.hint}</span> : null}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="px-4 py-6 text-center text-sm text-white/40">
                    No matches. Try "model" or "settings".
                  </div>
                )}
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  )
}

export default CommandPalette
