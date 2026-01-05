'use client'

import * as React from 'react'
import { Check, ChevronsUpDown } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Checkbox } from './ui/checkbox'

type Translation = {
  author_id: number
  author_name: string
  translation: Array<{
    id: number
    num_sentences: number
    sentences: Array<{
      id: number
      text: string
    }>
  }>
}

export function AuthorPicker({
  translations,
  selectedAuthors,
  setSelectedAuthors,
  // authorId,
  // setAuthorId,
}: {
  translations: Translation[]
  selectedAuthors: number[]
  setSelectedAuthors: (list: number[]) => void
  // authorId: number
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[200px] justify-between"
        >
          {selectedAuthors.length === 0
            ? 'Select translator...'
            : selectedAuthors.length === 1
              ? translations.find(
                  (translation) =>
                    translation.author_id ===
                    translations[selectedAuthors[0] - 1].author_id,
                )?.author_name
              : (translations.find(
                  (translation) =>
                    translation.author_id ===
                    translations[selectedAuthors[0] - 1].author_id,
                )?.author_name ?? '') + ' et al'}
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0">
        <Command>
          <CommandInput placeholder="Search translator..." className="h-9" />
          <CommandList>
            <CommandEmpty>No translator found.</CommandEmpty>
            <CommandGroup>
              {translations.map((translation) => (
                <CommandItem
                  className="flex justify-between"
                  key={translation.author_id}
                  value={translation.author_name}
                  // onSelect={() => {
                  //   setOpen(false)
                  // }}
                >
                  {translation.author_name}
                  <Checkbox
                    checked={
                      selectedAuthors.includes(translation.author_id)
                        ? true
                        : false
                    }
                    onCheckedChange={() => {
                      setSelectedAuthors(
                        selectedAuthors.includes(translation.author_id)
                          ? selectedAuthors.filter(
                              (id) => id !== translation.author_id,
                            )
                          : [...selectedAuthors, translation.author_id],
                      )
                    }}
                    // className={cn(
                    //   'ml-auto',
                    //   selectedAuthors.includes(translation.author_id)
                    //     ? 'opacity-100'
                    //     : 'opacity-0',
                    // )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
