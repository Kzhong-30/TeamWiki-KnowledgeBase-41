import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Alert, Button } from 'antd';
import { ReloadOutlined, HomeOutlined } from '@ant-design/icons';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ error, errorInfo });
    console.error('Error Boundary caught an error:', error, errorInfo);
  }

  componentDidMount() {
    const handleRejection = (event: PromiseRejectionEvent) => {
      this.setState({
        hasError: true,
        error: event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
        errorInfo: null
      });
    };

    window.addEventListener('unhandledrejection', handleRejection);
    this.cleanup = () => {
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }

  cleanup?: () => void;

  componentWillUnmount() {
    this.cleanup?.();
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          padding: '20px'
        }}>
          <Alert
            message="页面出错了"
            description={
              <div style={{ marginTop: '16px' }}>
                <p style={{ marginBottom: '8px', fontSize: '14px' }}>
                  {this.state.error?.message || '未知错误'}
                </p>
                {this.state.errorInfo?.componentStack && (
                  <pre style={{ 
                    backgroundColor: '#f5f5f5', 
                    padding: '12px', 
                    borderRadius: '4px',
                    maxHeight: '200px',
                    overflowY: 'auto',
                    fontSize: '12px',
                    color: '#666'
                  }}>
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            }
            type="error"
            showIcon
            style={{ width: '100%', maxWidth: '600px' }}
          />
          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            <Button
              type="primary"
              icon={<ReloadOutlined />}
              onClick={this.handleRetry}
            >
              重新加载
            </Button>
            <Button
              icon={<HomeOutlined />}
              onClick={this.handleGoHome}
            >
              返回首页
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;