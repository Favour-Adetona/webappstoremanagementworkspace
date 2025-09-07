"use client"

import { useState, useEffect } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { WholesalersTable } from "@/components/wholesalers/wholesalers-table"
import { WholesalerForm } from "@/components/wholesalers/wholesaler-form"
import { getFromLocalStorage, saveToLocalStorage, isAdmin } from "@/lib/local-storage"
import { useRouter } from "next/navigation"

export function WholesalersPage() {
  const [wholesalers, setWholesalers] = useState<any[]>([])
  const [filteredWholesalers, setFilteredWholesalers] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [showWholesalerForm, setShowWholesalerForm] = useState(false)
  const [selectedWholesaler, setSelectedWholesaler] = useState<any>(null)
  const router = useRouter()
  const admin = isAdmin()

  // Redirect non-admin users
  useEffect(() => {
    if (!admin) {
      router.push("/dashboard")
    }
  }, [admin, router])

  // Load wholesalers from localStorage
  useEffect(() => {
    const wholesalersData = getFromLocalStorage("wholesalers") || []
    setWholesalers(wholesalersData)
    setFilteredWholesalers(wholesalersData)
  }, [])

  // Filter wholesalers based on search query
  useEffect(() => {
    if (!searchQuery) {
      setFilteredWholesalers(wholesalers)
      return
    }

    const query = searchQuery.toLowerCase()
    const filtered = wholesalers.filter(
      (wholesaler) =>
        wholesaler.name.toLowerCase().includes(query) ||
        wholesaler.contact.toLowerCase().includes(query) ||
        wholesaler.phone.includes(query) ||
        wholesaler.products.some((product: string) => product.toLowerCase().includes(query)),
    )

    setFilteredWholesalers(filtered)
  }, [wholesalers, searchQuery])

  // Handle adding a new wholesaler
  const handleAddWholesaler = (newWholesaler: any) => {
    const updatedWholesalers = [...wholesalers, newWholesaler]
    setWholesalers(updatedWholesalers)
    saveToLocalStorage("wholesalers", updatedWholesalers)
    setShowWholesalerForm(false)
  }

  // Handle editing a wholesaler
  const handleEditWholesaler = (updatedWholesaler: any) => {
    const updatedWholesalers = wholesalers.map((wholesaler) =>
      wholesaler.id === updatedWholesaler.id ? updatedWholesaler : wholesaler,
    )
    setWholesalers(updatedWholesalers)
    saveToLocalStorage("wholesalers", updatedWholesalers)
    setSelectedWholesaler(null)
    setShowWholesalerForm(false)
  }

  // Handle deleting a wholesaler
  const handleDeleteWholesaler = (wholesalerId: number) => {
    const updatedWholesalers = wholesalers.filter((wholesaler) => wholesaler.id !== wholesalerId)
    setWholesalers(updatedWholesalers)
    saveToLocalStorage("wholesalers", updatedWholesalers)
  }

  if (!admin) {
    return null // Redirect handled in useEffect
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
        <h2 className="text-3xl font-bold tracking-tight">Wholesaler Management</h2>
        <Button
          onClick={() => {
            setSelectedWholesaler(null)
            setShowWholesalerForm(true)
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Wholesaler
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="Search wholesalers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-sm"
          />
        </div>
      </div>

      <WholesalersTable
        wholesalers={filteredWholesalers}
        onEdit={(wholesaler) => {
          setSelectedWholesaler(wholesaler)
          setShowWholesalerForm(true)
        }}
        onDelete={handleDeleteWholesaler}
      />

      {showWholesalerForm && (
        <WholesalerForm
          wholesaler={selectedWholesaler}
          onSave={selectedWholesaler ? handleEditWholesaler : handleAddWholesaler}
          onCancel={() => {
            setShowWholesalerForm(false)
            setSelectedWholesaler(null)
          }}
        />
      )}
    </div>
  )
}
