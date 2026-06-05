import React, { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Card, List, Tag, Empty, Spin, Input, Space, Button } from 'antd';
import { SearchOutlined, ArrowLeftOutlined, FileTextOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { SearchResult } from '@/types';
import { searchApi } from '@/services/api';

const SearchResults: React.FC = observer(() => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [localQuery, setLocalQuery] = useState(query);
  const navigate = useNavigate();

  const performSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const data = await searchApi.search(searchQuery);
      setResults(data);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    performSearch(query);
  }, [query]);

  const handleSearch = () => {
    setSearchParams({ q: localQuery });
  };

  const handleResultClick = (result: SearchResult) => {
    navigate(`/spaces/${result.spaceId}/${result.id}`);
  };

  const highlightText = (html: string) => {
    return { __html: html };
  };

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/')}
          style={{ marginBottom: 16 }}
        >
          返回首页
        </Button>

        <h1 style={{ fontSize: 24, fontWeight: 700, margin: '0 0 16px' }}>
          搜索结果
        </h1>

        <Space.Compact style={{ width: '100%', maxWidth: 600 }}>
          <Input
            size="large"
            placeholder="输入搜索关键词..."
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            onPressEnter={handleSearch}
            prefix={<SearchOutlined />}
          />
          <Button
            type="primary"
            size="large"
            icon={<SearchOutlined />}
            onClick={handleSearch}
          >
            搜索
          </Button>
        </Space.Compact>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : results.length === 0 ? (
        <Empty
          description={query ? '未找到相关文档' : '请输入搜索关键词'}
          style={{ padding: 60 }}
        />
      ) : (
        <Card>
          <div style={{ marginBottom: 16, color: '#8c8c8c' }}>
            找到 {results.length} 个相关结果
          </div>
          <List
            itemLayout="vertical"
            dataSource={results}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                style={{ cursor: 'pointer', padding: '16px 0', borderBottom: '1px solid #f0f0f0' }}
                onClick={() => handleResultClick(item)}
              >
                <List.Item.Meta
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FileTextOutlined style={{ color: '#1890ff' }} />
                      <span
                        dangerouslySetInnerHTML={highlightText(item.highlightedName)}
                        style={{ fontSize: 16, fontWeight: 500 }}
                      />
                      <Tag
                        style={{
                          marginLeft: 'auto',
                          background: `${item.space.color}15`,
                          color: item.space.color,
                          border: 'none',
                          fontSize: 12
                        }}
                      >
                        {item.space.icon} {item.space.name}
                      </Tag>
                    </div>
                  }
                  description={
                    <div style={{ marginTop: 8 }}>
                      <p
                        dangerouslySetInnerHTML={highlightText(item.highlightedContent)}
                        style={{
                          margin: 0,
                          color: 'rgba(0, 0, 0, 0.65)',
                          lineHeight: 1.6
                        }}
                      />
                      <div style={{ marginTop: 8, color: '#8c8c8c', fontSize: 12 }}>
                        更新于 {new Date(item.updatedAt).toLocaleString()}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      )}
    </div>
  );
});

export default SearchResults;
