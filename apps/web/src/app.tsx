import { useEffect, useRef, type ChangeEvent } from 'react'
import { useAtom } from 'jotai'
import { Toaster, toast } from 'sonner'
import { useSessionStore } from './stores/session'
import { useSettingsStore } from './stores/settings'
import { settingsOpenAtom, paletteOpenAtom } from './stores/ui'
import HUD from './components/HUD'
import SessionDock from './components/SessionDock'
import ChatPane from './components/ChatPane'
import CommandPalette from './components/CommandPalette'
import SettingsDrawer from './components/SettingsDrawer'

const downloadTextFile = (filename: string, text: string) => {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

const App = () => {
  const createSession = useSessionStore((state) => state.createSession)
  const importSessions = useSessionStore((state) => state.importSessions)
  const exportSessions = useSessionStore((state) => state.exportSessions)
  const clearSession = useSessionStore((state) => state.clearSession)
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const cancelStreaming = useSessionStore((state) => state.cancelStreaming)

  const refreshModels = useSettingsStore((state) => state.refreshModels)
  const setActiveModel = useSettingsStore((state) => state.setActiveModel)
  const [isSettingsOpen, setSettingsOpen] = useAtom(settingsOpenAtom)
  const [, setPaletteOpen] = useAtom(paletteOpenAtom)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    refreshModels().catch((error) => console.error('Failed to bootstrap models', error))
  }, [refreshModels])

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        createSession()
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        const payload = JSON.stringify(exportSessions(), null, 2)
        downloadTextFile('black-chamber-sessions.json', payload)
        toast.success('Sessions exported')
      }
      if ((event.metaKey || event.ctrlKey) && event.key === ',') {
        event.preventDefault()
        setSettingsOpen(true)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [createSession, exportSessions, setSettingsOpen])

  const handleImport = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const payload = JSON.parse(text)
      importSessions(payload)
      toast.success('Sessions imported')
    } catch (error) {
      toast.error('Failed to import sessions')
      console.error(error)
    } finally {
      event.target.value = ''
    }
  }

  return (
    <div className="flex h-full min-h-screen flex-col bg-background text-white">
      <HUD
        onOpenSettings={() => setSettingsOpen(true)}
        onNewSession={() => {
          cancelStreaming()
          createSession()
        }}
        onExport={() => {
          const payload = JSON.stringify(exportSessions(), null, 2)
          downloadTextFile('black-chamber-sessions.json', payload)
          toast.success('Sessions exported')
        }}
        onImportRequest={handleImport}
        onOpenPalette={() => setPaletteOpen(true)}
      />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <SessionDock
          onCreate={() => createSession()}
          onImport={handleImport}
        />
        <main className="flex flex-1 min-h-0 flex-col">
          <ChatPane />
        </main>
      </div>

      <CommandPalette
        onNewChat={() => createSession()}
        onClearChat={() => clearSession(activeSessionId)}
        onOpenSettings={() => setSettingsOpen(true)}
        onExport={() => {
          const payload = JSON.stringify(exportSessions(), null, 2)
          downloadTextFile('black-chamber-sessions.json', payload)
          toast.success('Sessions exported')
        }}
        onImport={handleImport}
        onRefreshModels={() => refreshModels()}
        onSelectModel={(model) => setActiveModel(model)}
      />
      <SettingsDrawer open={isSettingsOpen} onClose={() => setSettingsOpen(false)} />

      <input
        type="file"
        accept="application/json"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <Toaster theme="dark" position="bottom-right" richColors closeButton />
    </div>
  )
}

export default App
