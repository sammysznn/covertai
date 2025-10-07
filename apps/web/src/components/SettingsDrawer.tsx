import { Fragment } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { ModelSwitcher } from './ModelSwitcher'

interface SettingsDrawerProps {
  open: boolean
  onClose: () => void
}

export const SettingsDrawer = ({ open, onClose }: SettingsDrawerProps) => {
  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="relative z-[90]">
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-150"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/70" aria-hidden="true" />
        </Transition.Child>

        <div className="fixed inset-y-0 right-0 flex max-w-full">
          <Transition.Child
            as={Fragment}
            enter="transform transition ease-out duration-200"
            enterFrom="translate-x-full"
            enterTo="translate-x-0"
            leave="transform transition ease-in duration-150"
            leaveFrom="translate-x-0"
            leaveTo="translate-x-full"
          >
            <Dialog.Panel className="w-screen max-w-lg bg-background/95 p-6 text-white shadow-[0_0_50px_rgba(0,0,0,0.5)]">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <Dialog.Title className="text-lg font-semibold tracking-tight">Mission Settings</Dialog.Title>
                  <Dialog.Description className="text-xs uppercase tracking-[0.3em] text-white/40">
                    Configure runtime, security, and appearance
                  </Dialog.Description>
                </div>
                <button
                  onClick={onClose}
                  className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-sm text-white/60 transition hover:border-accent/50 hover:text-accent"
                >
                  Close
                </button>
              </div>

              <div className="mt-6 space-y-6 overflow-y-auto pr-2 scrollbar-thin">
                <ModelSwitcher />

                <section className="rounded-2xl border border-white/10 bg-black/30 p-4 text-sm">
                  <h3 className="text-sm font-semibold tracking-tight text-white">About Black Chamber</h3>
                  <p className="mt-2 text-white/60">
                    Black Chamber is a privacy-first operations interface for local large language models.
                    All inference happens on hardware you control. Configure Ollama or llama.cpp as your
                    runtime, or route traffic through the optional Cloudflare Worker proxy with bearer
                    authentication for remote field devices.
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-white/40">
                    <li>• Streaming responses with per-session telemetry</li>
                    <li>• Local persistence via IndexedDB</li>
                    <li>• Command palette for rapid mission control</li>
                    <li>• No analytics, tracking, or external font/CDN usage</li>
                  </ul>
                </section>
              </div>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  )
}

export default SettingsDrawer
