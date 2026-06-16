import requests
import xml.etree.ElementTree as ET
from flask import Flask, render_template, jsonify

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        
        # Atom namespaces
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        releases = []
        for entry in root.findall('atom:entry', ns):
            id_val = entry.find('atom:id', ns)
            title_val = entry.find('atom:title', ns)
            updated_val = entry.find('atom:updated', ns)
            if updated_val is None:
                updated_val = entry.find('atom:published', ns)
            content_val = entry.find('atom:content', ns)
            link_el = entry.find('atom:link', ns)
            
            link_href = link_el.attrib.get('href', '') if link_el is not None else ''
            
            releases.append({
                'id': id_val.text if id_val is not None else '',
                'title': title_val.text if title_val is not None else 'BigQuery Release Note',
                'updated': updated_val.text if updated_val is not None else '',
                'content': content_val.text if content_val is not None else '',
                'link': link_href
            })
            
        return jsonify(releases)
    except Exception as e:
        return jsonify({"error": "Failed to fetch or parse release notes"}), 500

if __name__ == '__main__':
    app.run(debug=True)

