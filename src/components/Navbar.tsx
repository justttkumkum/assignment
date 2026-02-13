import { OrganizationSwitcher, UserButton } from '@clerk/nextjs'

export function Navbar() {
  return (
    <nav className="flex items-center justify-between p-4 border-b">
      <div className="flex items-center space-x-4">
        <h1 className="text-xl font-semibold">Status Page</h1>
      </div>
      <div className="flex items-center space-x-4">
        <OrganizationSwitcher />
        <UserButton />
      </div>
    </nav>
  )
}