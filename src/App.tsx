import * as React from 'react'
import { PosterOverlay } from '@/components/PosterOverlay'
import { TopBar } from '@/components/TopBar'
import { UIProvider } from '@/state/ui'
import { CommandPalette } from '@/components/CommandPalette'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { OnboardingTour } from '@/components/OnboardingTour'

export function App() {
  const [admin, setAdmin] = React.useState(false)
  return (
    <UIProvider>
      <div className="min-h-full w-full bg-background">
        <TopBar admin={admin} onToggleAdmin={() => setAdmin((a: boolean) => !a)} />
        <div className="mx-auto max-w-[1400px] px-4 py-6">
          <Card className="bg-transparent border-0 shadow-none">
            <CardHeader className="p-0 pb-4">
              <CardTitle className="text-2xl">Periodic Table of Windows Events</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <PosterOverlay admin={admin} />
            </CardContent>
          </Card>
        </div>
        <CommandPalette />
        <OnboardingTour />
      </div>
    </UIProvider>
  )
}


