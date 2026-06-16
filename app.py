from flask import Flask, jsonify, render_template, request
import urllib.request
import xml.etree.ElementTree as ET
import re
import time
import os

app = Flask(__name__)

# Simple in-memory cache
cache = {
    "data": None,
    "last_updated": 0
}

CACHE_DURATION = 600  # 10 minutes cache duration

def parse_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    
    try:
        # Timeout after 10s to prevent hanging
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
    except Exception as e:
        print(f"Error fetching RSS feed: {e}")
        raise e

    try:
        root = ET.fromstring(xml_data)
    except Exception as e:
        print(f"Error parsing XML: {e}")
        raise e

    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    entries = []
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        link_elem = entry.find('atom:link[@rel="alternate"]', ns)
        link = link_elem.get('href') if link_elem is not None else ""
        content_elem = entry.find('atom:content', ns)
        
        if content_elem is None or content_elem.text is None:
            continue
            
        html_content = content_elem.text
        # Split by h3 header tag
        parts = re.split(r'<h3>(.*?)</h3>', html_content)
        
        items = []
        if len(parts) > 1:
            for i in range(1, len(parts), 2):
                note_type = parts[i].strip()
                note_body = parts[i+1].strip() if i+1 < len(parts) else ""
                
                # Strip HTML tags to get pure plain text for Tweeting
                plain_text = re.sub(r'<[^>]+>', '', note_body)
                plain_text = re.sub(r'\s+', ' ', plain_text).strip()
                
                items.append({
                    'type': note_type,
                    'html': note_body,
                    'text': plain_text
                })
        else:
            # Fallback if XML content is not formatted with h3 tags
            plain_text = re.sub(r'<[^>]+>', '', html_content)
            plain_text = re.sub(r'\s+', ' ', plain_text).strip()
            items.append({
                'type': 'Update',
                'html': html_content,
                'text': plain_text
            })
            
        entries.append({
            'date': date_str,
            'updated': updated_str,
            'link': link,
            'items': items
        })
        
    return entries

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = time.time()
    
    if force_refresh or not cache["data"] or (now - cache["last_updated"] > CACHE_DURATION):
        try:
            notes = parse_release_notes()
            cache["data"] = notes
            cache["last_updated"] = now
            return jsonify({
                "status": "success",
                "notes": notes,
                "cached": False,
                "last_updated": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(now))
            })
        except Exception as e:
            # If fetch fails but we have stale cache, serve it rather than crash
            if cache["data"]:
                return jsonify({
                    "status": "success",
                    "notes": cache["data"],
                    "cached": True,
                    "last_updated": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(cache["last_updated"])),
                    "warning": f"Failed to refresh feed: {str(e)}. Served from stale cache."
                })
            
            return jsonify({
                "status": "error",
                "message": f"Failed to retrieve release notes: {str(e)}"
            }), 500
            
    return jsonify({
        "status": "success",
        "notes": cache["data"],
        "cached": True,
        "last_updated": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(cache["last_updated"]))
    })

if __name__ == '__main__':
    # Flask runs locally on port 5000
    app.run(debug=True, host='127.0.0.1', port=5000)
stream_handler = None
