interface JavaBridge {
  query(sql: string, paramsJson: string): string;
  update(sql: string, paramsJson: string): string;
  saveFile(defaultFileName: string, base64Content: string): void;
  printFile(defaultFileName: string, base64Content: string): void;
  openFile(defaultFileName: string, base64Content: string): void;
}

interface Window {
  javaBridge?: JavaBridge;
}
