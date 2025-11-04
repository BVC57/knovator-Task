import useSWR, { mutate } from 'swr';
import { useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000';

const fetcher = url => fetch(API_BASE + url)
  .then(r => {
    if (!r.ok) throw new Error('Network response was not ok');
    return r.json();
  })
  .catch(err => {
    console.error('Fetch error:', err);
    throw err;
  });

export default function Imports() {
  const { data, error } = useSWR('/api/imports', fetcher, { refreshInterval: 0 });
  const [fetchInProgress, setFetchInProgress] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  
  const triggerFetch = async () => {
    setFetchInProgress(true);
    setFetchError(null);
    try {
      const response = await fetch(API_BASE + '/fetch', { method: 'POST' });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error || 'Fetch failed');
      mutate('/api/imports'); // Refresh the data
    } catch (err) {
      setFetchError(err.message);
      console.error('Fetch error:', err);
    } finally {
      setFetchInProgress(false);
    }
  };

  useEffect(() => {
    // connect to server SSE endpoint for real-time updates
    const base = process.env.NEXT_PUBLIC_API_BASE || '';
    const url = (base || '') + '/sse/imports';
    let es;
    try {
      es = new EventSource(url);
      es.onmessage = (e) => {
        try {
          // when an update arrives, revalidate import logs
          mutate('/api/imports');
        } catch (err) {
          console.warn('SSE message parse error', err);
        }
      };
      es.onerror = (err) => {
        // If Redis is not available, SSE will fail - fallback to polling
        console.warn('SSE connection failed, falling back to polling');
        es.close();
        // Set up polling every 5 seconds instead
        const pollInterval = setInterval(() => {
          mutate('/api/imports');
        }, 5000);
        return () => clearInterval(pollInterval);
      };
    } catch (e) {
      console.warn('Failed to initialize SSE, using polling instead');
      // Set up polling if SSE fails
      const pollInterval = setInterval(() => {
        mutate('/api/imports');
      }, 5000);
      return () => clearInterval(pollInterval);
    }
    return () => es?.close();
  }, []);

  if (error) return <div className="error">Error loading import history: {error.message}</div>;
  
  return (
    <div style={{ padding: 20 }}>
      <h2>Job Importer Dashboard</h2>
      
      <div style={{ marginBottom: 20 }}>
        <button 
          onClick={triggerFetch} 
          disabled={fetchInProgress}
          style={{
            padding: '8px 16px',
            fontSize: '14px',
            backgroundColor: fetchInProgress ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: fetchInProgress ? 'not-allowed' : 'pointer'
          }}
        >
          {fetchInProgress ? 'Fetching...' : 'Trigger Manual Fetch'}
        </button>
        {fetchError && (
          <div style={{ color: 'red', marginTop: 10 }}>
            Error: {fetchError}
          </div>
        )}
      </div>

      <div style={{ marginBottom: 20 }}>
        <h3>Import History</h3>
        {!data ? (
          <div>Loading import history...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 10 }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa' }}>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'left' }}>Source</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'left' }}>Time</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>Fetched</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>Imported</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>New</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>Updated</th>
                <th style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>Failed</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row._id} style={{ borderBottom: '1px solid #dee2e6' }}>
                  <td style={{ padding: 12, border: '1px solid #dee2e6' }}>
                    <div style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {row.fileName}
                    </div>
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6' }}>
                    {new Date(row.timestamp).toLocaleString()}
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>
                    {row.totalFetched}
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>
                    {row.totalImported || 0}
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>
                    {row.newJobs || 0}
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>
                    {row.updatedJobs || 0}
                  </td>
                  <td style={{ padding: 12, border: '1px solid #dee2e6', textAlign: 'center' }}>
                    {row.failedJobs?.length || 0}
                    {row.failedJobs?.length > 0 && (
                      <div style={{ fontSize: '12px', color: 'red' }}>
                        Click to view errors
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
