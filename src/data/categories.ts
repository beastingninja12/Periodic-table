export type CategoryKey =
  | 'Logon/Logoff'
  | 'DS Access'
  | 'Account Logon'
  | 'Policy Change'
  | 'Object Access'
  | 'Detailed Tracking'
  | 'Account Management'
  | 'Privilege Use'
  | 'System'
  | 'Sysmon Events'
  | 'Sysmon'
  | 'Sysmon Process'
  | 'Sysmon Network'
  | 'Sysmon Registry'

export const CATEGORY_COLORS: Record<CategoryKey, string> = {
  'Logon/Logoff': '#6EE7F9',
  'DS Access': '#C084FC',
  'Account Logon': '#22D3EE',
  'Policy Change': '#F472B6',
  'Object Access': '#60A5FA',
  'Detailed Tracking': '#34D399',
  'Account Management': '#F59E0B',
  'Privilege Use': '#FB923C',
  'System': '#A3E635',
  'Sysmon Events': '#4DB6AC',
  'Sysmon': '#FF7043',
  'Sysmon Process': '#FF8A65',
  'Sysmon Network': '#FFD54F',
  'Sysmon Registry': '#A5D6A7',
}


