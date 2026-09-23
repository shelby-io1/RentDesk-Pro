from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Any, Optional
import base64
import os
import tempfile
import logging

from backend.database import execute_query, execute_update

logger = logging.getLogger("rentdesk_api")
router = APIRouter(prefix="/api", tags=["api"])

class QueryRequest(BaseModel):
    sql: str
    params: Optional[List[Any]] = []

class FileRequest(BaseModel):
    defaultFileName: str
    base64Content: str

def decode_base64_data(content: str) -> bytes:
    if "," in content:
        content = content.split(",", 1)[1]
    content = content.strip()
    # Add padding if missing
    missing_padding = len(content) % 4
    if missing_padding:
        content += "=" * (4 - missing_padding)
    return base64.b64decode(content)

@router.post("/query")
def api_query(req: QueryRequest):
    try:
        return execute_query(req.sql, req.params)
    except Exception as e:
        logger.error(f"API Query error [{req.sql}]: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/update")
def api_update(req: QueryRequest):
    try:
        return execute_update(req.sql, req.params)
    except Exception as e:
        logger.error(f"API Update error [{req.sql}]: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/save-file")
def save_file(req: FileRequest):
    try:
        data = decode_base64_data(req.base64Content)
        downloads_dir = os.path.join(os.path.expanduser("~"), "Downloads")
        if not os.path.exists(downloads_dir):
            downloads_dir = tempfile.gettempdir()
            
        file_path = os.path.join(downloads_dir, req.defaultFileName)
        with open(file_path, "wb") as f:
            f.write(data)
            
        return {"success": True, "path": file_path, "message": f"Saved to {file_path}"}
    except Exception as e:
        logger.error(f"Save file error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/open-file")
def open_file(req: FileRequest):
    try:
        data = decode_base64_data(req.base64Content)
        temp_dir = tempfile.gettempdir()
        file_path = os.path.join(temp_dir, req.defaultFileName)
        with open(file_path, "wb") as f:
            f.write(data)
            
        if os.name == 'nt':
            os.startfile(file_path)
        return {"success": True, "path": file_path}
    except Exception as e:
        logger.error(f"Open file error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
