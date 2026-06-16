from unittest.mock import patch, MagicMock

SAMPLE_ATOM_FEED = """<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>BigQuery Release Notes</title>
  <entry>
    <id>tag:google.com,2026:bq-note-1</id>
    <title>BigQuery update on 2026-06-15</title>
    <updated>2026-06-15T12:00:00Z</updated>
    <content type="html">&lt;p&gt;BigQuery now supports new SQL features.&lt;/p&gt;</content>
    <link href="https://cloud.google.com/bigquery/docs/release-notes#June_15_2026"/>
  </entry>
</feed>
"""

def test_home_page(client):
    response = client.get('/')
    assert response.status_code == 200

@patch('requests.get')
def test_get_releases_endpoint(mock_get, client):
    mock_response = MagicMock()
    mock_response.status_code = 200
    mock_response.content = SAMPLE_ATOM_FEED.encode('utf-8')
    mock_get.return_value = mock_response

    response = client.get('/api/releases')
    assert response.status_code == 200
    data = response.json
    assert len(data) == 1
    assert data[0]['id'] == "tag:google.com,2026:bq-note-1"
    assert data[0]['title'] == "BigQuery update on 2026-06-15"
    assert data[0]['updated'] == "2026-06-15T12:00:00Z"
    assert "BigQuery now supports new SQL features" in data[0]['content']
    assert data[0]['link'] == "https://cloud.google.com/bigquery/docs/release-notes#June_15_2026"

@patch('requests.get')
def test_get_releases_endpoint_failure(mock_get, client):
    mock_get.side_effect = Exception("Connection error")
    response = client.get('/api/releases')
    assert response.status_code == 500
    assert response.json == {"error": "Failed to fetch or parse release notes"}

