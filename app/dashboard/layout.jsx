import DashboardSidebar from '../../components/DashboardSidebar.jsx';

export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-light-surface dark:bg-dark-surface">
      <DashboardSidebar />
      <main className="flex-1 ml-16 lg:ml-64 transition-all duration-300 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
