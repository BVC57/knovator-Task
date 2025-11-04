import Link from 'next/link';

export default function Home() {
  return (
    <div style={{ padding: 20, maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ color: '#333', marginBottom: 30 }}>Job Importer Dashboard</h1>
      
      <div style={{ display: 'grid', gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <Link href="/imports" style={{ textDecoration: 'none' }}>
          <div style={{ 
            padding: 20, 
            backgroundColor: '#f8f9fa', 
            borderRadius: 8, 
            border: '1px solid #dee2e6',
            cursor: 'pointer',
            transition: 'transform 0.2s',
            ':hover': { transform: 'scale(1.02)' }
          }}>
            <h2 style={{ color: '#007bff', marginBottom: 10 }}>Import History</h2>
            <p style={{ color: '#666' }}>View import logs, track successes and failures, and trigger manual imports</p>
          </div>
        </Link>

        <Link href="/jobs" style={{ textDecoration: 'none' }}>
          <div style={{ 
            padding: 20, 
            backgroundColor: '#f8f9fa', 
            borderRadius: 8, 
            border: '1px solid #dee2e6',
            cursor: 'pointer',
            transition: 'transform 0.2s',
            ':hover': { transform: 'scale(1.02)' }
          }}>
            <h2 style={{ color: '#28a745', marginBottom: 10 }}>Jobs List</h2>
            <p style={{ color: '#666' }}>Browse and search all imported jobs in the database</p>
          </div>
        </Link>
      </div>

      <div style={{ marginTop: 40, padding: 20, backgroundColor: '#e9ecef', borderRadius: 8 }}>
        <h3 style={{ color: '#333', marginBottom: 10 }}>System Status</h3>
        <ul style={{ color: '#666' }}>
          <li>Importing from {process.env.NEXT_PUBLIC_FEED_COUNT || '9'} job feeds</li>
          <li>Real-time updates via Server-Sent Events</li>
          <li>Automatic hourly imports</li>
          <li>In-memory queue processing</li>
        </ul>
      </div>
    </div>
  );
}
