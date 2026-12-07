export interface Expedition {
  id: string
  name: string
  description: string
  status: string
  created_by: string
  created_at: string
}

export interface Character {
  id: string
  expedition_id: string
  profile_id: string
  profile_name: string
  name: string
  notes: string
  is_active: boolean
  created_at: string
}

export interface Currency {
  id: string
  expedition_id: string
  code: string
  name: string
  symbol: string
  total_supply: number
  distributed: number
  remaining_supply: number
  created_at: string
}

export interface WalletBalance {
  currency_id: string
  currency_code: string
  currency_name: string
  symbol: string
  balance: number
}

export interface Shop {
  id: string
  expedition_id: string
  name: string
  npc_name?: string
  description: string
  is_open: boolean
  created_at: string
}

export interface ArgoItem {
  id: string
  expedition_id: string
  shop_id: string | null
  owner_character_id: string | null
  owner_character_name: string
  name: string
  physical_desc: string
  game_desc: string
  quantity: number
  has_image: boolean
  image_mime: string
  price_currency_id: string | null
  price_currency_code: string
  price_symbol: string
  price_amount: number
  created_at: string
  updated_at: string
}

export interface Trade {
  id: string
  expedition_id: string
  from_character_id: string
  from_character_name: string
  to_character_id: string
  to_character_name: string
  offered_item_id: string | null
  offered_item_name: string
  offered_quantity: number
  currency_id: string | null
  currency_code: string
  currency_symbol: string
  currency_amount: number
  symbolic_note: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
  resolved_at: string | null
}

export interface PlayerNote {
  id: string
  character_id: string
  item_id: string | null
  title: string
  content: string
  updated_at: string
}

export interface ArgoStateResponse {
  expedition_id: string
  character_id: string
  expeditions: Expedition[]
  characters: Character[]
  my_characters: Character[]
  currencies: Currency[]
  wallet: WalletBalance[]
  shops: Shop[]
  shop_items: ArgoItem[]
  inventory: ArgoItem[]
  all_items: ArgoItem[]
  trades: Trade[]
  notes: PlayerNote[]
}