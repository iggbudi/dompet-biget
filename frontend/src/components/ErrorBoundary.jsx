import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          padding: '2rem', textAlign: 'center', maxWidth: '500px',
          margin: '2rem auto', background: '#fff', borderRadius: '16px',
          border: '1px solid #e5e7eb',
        }}>
          <h2 style={{ color: '#dc2626', marginBottom: '0.5rem' }}>Terjadi Kesalahan</h2>
          <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
            {this.state.error?.message || 'Terjadi kesalahan. Silakan muat ulang halaman.'}
          </p>
          <button onClick={() => this.setState({ hasError: false, error: null })}
            style={{ background: '#00c896', color: '#042f24', border: 'none', borderRadius: '12px',
              padding: '0.75rem 1.5rem', fontWeight: 600, cursor: 'pointer' }}>
            Coba Lagi
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
