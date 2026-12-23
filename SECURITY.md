# 回報安全問題

請優先使用 GitHub Security 分頁的「Report a vulnerability」。若尚未啟用，請開一般 issue 要求私下聯絡，先不要公開敏感細節。請提供版本、作業系統、Chrome 版本、預期與實際結果。不要附上帳密、私人頁面內容或真實詞庫。

# 發版檢查

執行 node tests/check.cjs 、node tests/dynamic.cjs 與 node tests/popup.cjs。三者以模擬環境驗證，不取代 Chrome 實測。

在獨立 Chrome 使用者設定檔中載入未封裝版本，確認首次標記、無限捲動、內文替換、停用還原、網站例外和重新開機後設定。另用同一路徑從舊版升級，確認停用狀態及自訂詞保留，測試取消清除舊同步資料。用開發人員工具確認無外掛主動發出的網路請求。檢查封裝檔只含執行所需檔案、授權與說明，將 ZIP 和校驗檔一起發布。
