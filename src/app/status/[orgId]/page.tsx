'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

type Service = {
  id: string
  name: string
  status: 'operational' | 'degraded' | 'outage'
  org_id: string
}

type Incident = {
  id: string
  title: string
  description: string | null
  status: 'investigating' | 'resolved'
  service_id: string
  org_id: string
  created_at: string
}

export default function StatusPage({ params }: { params: { orgId: string } }) {
  const { orgId } = params
  const [services, setServices] = useState<Service[]>([])
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
    subscribeToChanges()
  }, [orgId])

  const fetchData = async () => {
    const [servicesRes, incidentsRes] = await Promise.all([
      supabase.from('services').select('*').eq('org_id', orgId),
      supabase.from('incidents').select('*').eq('org_id', orgId).neq('status', 'resolved')
    ])
    if (servicesRes.error) console.error(servicesRes.error)
    else setServices(servicesRes.data || [])
    if (incidentsRes.error) console.error(incidentsRes.error)
    else setIncidents(incidentsRes.data || [])
    setLoading(false)
  }

  const subscribeToChanges = () => {
    const channel = supabase
      .channel('services-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'services', filter: `org_id=eq.${orgId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setServices(prev => [...prev, payload.new as Service])
          } else if (payload.eventType === 'UPDATE') {
            setServices(prev => prev.map(s => s.id === payload.new.id ? payload.new as Service : s))
          } else if (payload.eventType === 'DELETE') {
            setServices(prev => prev.filter(s => s.id !== payload.old.id))
          }
        }
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }

  const getStatusColor = (status: Service['status']) => {
    switch (status) {
      case 'operational': return 'bg-green-500'
      case 'degraded': return 'bg-yellow-500'
      case 'outage': return 'bg-red-500'
    }
  }

  const getOverallStatus = () => {
    if (services.some(s => s.status === 'outage')) return 'Major Outage'
    if (services.some(s => s.status === 'degraded')) return 'Partial Outage'
    return 'All Systems Operational'
  }

  if (loading) return <div className="flex justify-center items-center h-screen">Loading...</div>

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Status Page</h1>
          <div className="flex justify-center items-center space-x-2">
            <div className={`w-4 h-4 rounded-full ${services.length ? getStatusColor(services.every(s => s.status === 'operational') ? 'operational' : services.some(s => s.status === 'outage') ? 'outage' : 'degraded') : 'bg-gray-400'}`}></div>
            <span className="text-xl">{getOverallStatus()}</span>
          </div>
        </div>

        {incidents.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Active Incidents</h2>
            {incidents.map((incident) => (
              <Alert key={incident.id} className="mb-4">
                <AlertTitle>{incident.title}</AlertTitle>
                <AlertDescription>{incident.description}</AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Card key={service.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {service.name}
                  <Badge variant="secondary" className={`${getStatusColor(service.status)} text-white`}>
                    {service.status}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className={`w-full h-8 rounded ${getStatusColor(service.status)}`}></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}