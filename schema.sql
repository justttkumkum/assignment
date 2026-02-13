-- Create services table
CREATE TABLE services (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT CHECK (status IN ('operational', 'degraded', 'outage')) DEFAULT 'operational',
  org_id TEXT NOT NULL
);

-- Create incidents table
CREATE TABLE incidents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('investigating', 'resolved')) DEFAULT 'investigating',
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;

-- Policies for services: Public can SELECT, Authenticated can INSERT/UPDATE
CREATE POLICY "Public can view services" ON services FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert services" ON services FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update services" ON services FOR UPDATE USING (auth.role() = 'authenticated');

-- Policies for incidents: Public can SELECT, Authenticated can INSERT/UPDATE
CREATE POLICY "Public can view incidents" ON incidents FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert incidents" ON incidents FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can update incidents" ON incidents FOR UPDATE USING (auth.role() = 'authenticated');