'use client'

import { useEffect, useState } from 'react'
import { useOrganization } from '@clerk/nextjs'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Navbar } from '@/components/Navbar'

type Service = {
  id: string
  name: string
  status: 'operational' | 'degraded' | 'outage'
  org_id: string
}

export default function Dashboard() {
  const { organization } = useOrganization()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [newServiceName, setNewServiceName] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    if (organization) {
      fetchServices()
    }
  }, [organization])

  const fetchServices = async () => {
    if (!organization) return
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .eq('org_id', organization.id)
    if (error) console.error(error)
    else setServices(data || [])
    setLoading(false)
  }

  const addService = async () => {
    if (!organization || !newServiceName.trim()) return
    const { error } = await supabase
      .from('services')
      .insert({ name: newServiceName, org_id: organization.id })
    if (error) console.error(error)
    else {
      setNewServiceName('')
      setDialogOpen(false)
      fetchServices()
    }
  }

  const updateStatus = async (serviceId: string, status: Service['status']) => {
    const { error } = await supabase
      .from('services')
      .update({ status })
      .eq('id', serviceId)
    if (error) console.error(error)
    else {
      setServices(services.map(s => s.id === serviceId ? { ...s, status } : s))
    }
  }

  if (!organization) return <div>Loading...</div>

  return (
    <div>
      <Navbar />
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl">Services</h2>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>Add Service</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Service</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Service Name</Label>
                  <Input
                    id="name"
                    value={newServiceName}
                    onChange={(e) => setNewServiceName(e.target.value)}
                    placeholder="Enter service name"
                  />
                </div>
                <Button onClick={addService}>Add Service</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        {loading ? (
          <div>Loading...</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell>{service.name}</TableCell>
                  <TableCell>
                    <Select
                      value={service.status}
                      onValueChange={(value: Service['status']) => updateStatus(service.id, value)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="operational">Operational</SelectItem>
                        <SelectItem value="degraded">Degraded</SelectItem>
                        <SelectItem value="outage">Outage</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {/* Future: Edit/Delete buttons */}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}