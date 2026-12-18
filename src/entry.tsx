import {useLayoutEffect, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {GlassTabs} from '@/components/liquid-glass'

const profiles = [
  {value:'everyday', label:'Everyday'},
  {value:'sandbox', label:'Sandbox'},
] as const

export function ProfilePicker() {
  const [value,setValue] = useState<'everyday'|'sandbox'>('everyday')
  useLayoutEffect(()=>{
    const section = document.getElementById('story')!
    section.dataset.active = value
    return ()=>{delete section.dataset.active}
  },[value])
  return <GlassTabs aria-label="Compare browser profiles" size="lg" options={profiles}
    value={value} onValueChange={setValue} highlightClassName="bg-white"/>
}
if(typeof document !== 'undefined') createRoot(document.getElementById('picker')!).render(<ProfilePicker/>)
