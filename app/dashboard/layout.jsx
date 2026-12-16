import DashboardSidebar from '../../components/DashboardSidebar.jsx';

export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-light-background dark:bg-dark-background">
      <DashboardSidebar />
      <div className="flex-1 ml-16 lg:ml-64 transition-all duration-300 flex flex-col min-w-0">
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
