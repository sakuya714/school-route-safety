// Supabase の接続先。値は Supabase の Project Settings → API Keys にある。
//
// ここに書いてよいのは「Publishable key」（sb_publishable_...）か、旧来の「anon key」だけ。
// これらはブラウザに渡る前提の公開用キーで、データは Supabase 側の RLS で守る。
// service_role / secret key は絶対にここに書かない（GitHubに上がると全データを操作できてしまう）。
//
// 空のままでも画面は開ける（ログインしていない扱いになる）。

const SUPABASE_URL = "https://ndzdoualrwcfhtiljyts.supabase.co";
const SUPABASE_KEY = "sb_publishable_AbUQpbysAxad7369rGbcBw_dhlBJXPp";
