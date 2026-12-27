
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "badges": {
                  Row: {
                    "art": Json | null,"days": number | null,"description": string,"ends_on": string | null,"from_time": string | null,"id": string,"kind": string | null,"mountains": string[] | null,"name": string,"pack_id": string | null,"season": string | null,"sprite": string,"starts_on": string | null,"to_time": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "art"?: Json | null,"days"?: number | null,"description": string,"ends_on"?: string | null,"from_time"?: string | null,"id": string,"kind"?: string | null,"mountains"?: string[] | null,"name": string,"pack_id"?: string | null,"season"?: string | null,"sprite": string,"starts_on"?: string | null,"to_time"?: string | null
                  }
                  Update: {
                    "art"?: Json | null,"days"?: number | null,"description"?: string,"ends_on"?: string | null,"from_time"?: string | null,"id"?: string,"kind"?: string | null,"mountains"?: string[] | null,"name"?: string,"pack_id"?: string | null,"season"?: string | null,"sprite"?: string,"starts_on"?: string | null,"to_time"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "badges_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "packs"
      referencedColumns: ["id"]
    }
                  ]
                },"check_ins": {
                  Row: {
                    "created_at": string,"geofence_id": string,"id": number,"mountain": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"geofence_id": string,"id"?: never,"mountain": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"geofence_id"?: string,"id"?: never,"mountain"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "check_ins_geofence_id_fkey"
      columns: ["geofence_id"]
isOneToOne: false
      referencedRelation: "geofences"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "check_ins_mountain_fkey"
      columns: ["mountain"]
isOneToOne: false
      referencedRelation: "mountains"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "check_ins_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"friendships": {
                  Row: {
                    "addressee_id": string,"created_at": string,"requester_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "addressee_id": string,"created_at"?: string,"requester_id": string,"status"?: string
                  }
                  Update: {
                    "addressee_id"?: string,"created_at"?: string,"requester_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "friendships_addressee_id_fkey"
      columns: ["addressee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "friendships_requester_id_fkey"
      columns: ["requester_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gear": {
                  Row: {
                    "art": Json,"id": string,"name": string,"pack_id": string,"rarity": string,"slot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "art": Json,"id": string,"name": string,"pack_id": string,"rarity": string,"slot": string
                  }
                  Update: {
                    "art"?: Json,"id"?: string,"name"?: string,"pack_id"?: string,"rarity"?: string,"slot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gear_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "packs"
      referencedColumns: ["id"]
    }
                  ]
                },"geofences": {
                  Row: {
                    "area": unknown,"badge_id": string | null,"id": string,"kind": string,"mountain": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area": unknown,"badge_id"?: string | null,"id": string,"kind": string,"mountain": string,"name": string
                  }
                  Update: {
                    "area"?: unknown,"badge_id"?: string | null,"id"?: string,"kind"?: string,"mountain"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "geofences_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "geofences_mountain_fkey"
      columns: ["mountain"]
isOneToOne: false
      referencedRelation: "mountains"
      referencedColumns: ["id"]
    }
                  ]
                },"live_locations": {
                  Row: {
                    "expires_at": string,"lat": number,"lng": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expires_at": string,"lat": number,"lng": number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "expires_at"?: string,"lat"?: number,"lng"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "live_locations_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mountains": {
                  Row: {
                    "id": string,"lat": number,"lng": number,"name": string,"place": string,"radius_m": number,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"lat": number,"lng": number,"name": string,"place": string,"radius_m"?: number,"timezone": string
                  }
                  Update: {
                    "id"?: string,"lat"?: number,"lng"?: number,"name"?: string,"place"?: string,"radius_m"?: number,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"packs": {
                  Row: {
                    "art": Json,"description": string,"id": string,"name": string,"starts_on": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "art": Json,"description": string,"id": string,"name": string,"starts_on"?: string | null
                  }
                  Update: {
                    "art"?: Json,"description"?: string,"id"?: string,"name"?: string,"starts_on"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"preferences": {
                  Row: {
                    "profile_public": boolean,"share_default_minutes": number,"units": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "profile_public"?: boolean,"share_default_minutes"?: number,"units"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "profile_public"?: boolean,"share_default_minutes"?: number,"units"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar": NonNullable<Json>,"created_at": string,"display_name": string,"home_mountain": string | null,"id": string,"onboarded_at": string | null,"rider_type": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar"?: NonNullable<Json>,"created_at"?: string,"display_name": string,"home_mountain"?: string | null,"id": string,"onboarded_at"?: string | null,"rider_type"?: string,"username": string
                  }
                  Update: {
                    "avatar"?: NonNullable<Json>,"created_at"?: string,"display_name"?: string,"home_mountain"?: string | null,"id"?: string,"onboarded_at"?: string | null,"rider_type"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_home_mountain_fkey"
      columns: ["home_mountain"]
isOneToOne: false
      referencedRelation: "mountains"
      referencedColumns: ["id"]
    }
                  ]
                },"push_state": {
                  Row: {
                    "last_share_push_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "last_share_push_at"?: string,"user_id": string
                  }
                  Update: {
                    "last_share_push_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_state_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"push_tokens": {
                  Row: {
                    "token": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "token": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "token"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_tokens_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ski_features": {
                  Row: {
                    "difficulty": string | null,"geom": unknown,"id": number,"kind": string,"mountain": string,"name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "difficulty"?: string | null,"geom": unknown,"id"?: never,"kind": string,"mountain": string,"name"?: string | null
                  }
                  Update: {
                    "difficulty"?: string | null,"geom"?: unknown,"id"?: never,"kind"?: string,"mountain"?: string,"name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ski_features_mountain_fkey"
      columns: ["mountain"]
isOneToOne: false
      referencedRelation: "mountains"
      referencedColumns: ["id"]
    }
                  ]
                },"seasons": {
                  Row: {
                    "ends_on": string,"id": string,"name": string,"starts_on": string,"tagline": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ends_on": string,"id": string,"name": string,"starts_on": string,"tagline": string
                  }
                  Update: {
                    "ends_on"?: string,"id"?: string,"name"?: string,"starts_on"?: string,"tagline"?: string
                  }
                  Relationships: [
                    

                  ]
                },"trade_counts": {
                  Row: {
                    "count": number,"day": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"day"?: string,"user_id": string
                  }
                  Update: {
                    "count"?: number,"day"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trade_counts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"trades": {
                  Row: {
                    "created_at": string,"from_id": string,"give_gear": string,"id": string,"to_id": string,"want_gear": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_id": string,"give_gear": string,"id"?: string,"to_id": string,"want_gear"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"from_id"?: string,"give_gear"?: string,"id"?: string,"to_id"?: string,"want_gear"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "trades_from_id_fkey"
      columns: ["from_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trades_give_gear_fkey"
      columns: ["give_gear"]
isOneToOne: false
      referencedRelation: "gear"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trades_to_id_fkey"
      columns: ["to_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trades_want_gear_fkey"
      columns: ["want_gear"]
isOneToOne: false
      referencedRelation: "gear"
      referencedColumns: ["id"]
    }
                  ]
                },"trail_maps": {
                  Row: {
                    "control_points": Json,"height": number,"id": string,"path": string,"width": number
                  }
                  ComputedFields: never
                  Insert: {
                    "control_points": Json,"height": number,"id": string,"path": string,"width": number
                  }
                  Update: {
                    "control_points"?: Json,"height"?: number,"id"?: string,"path"?: string,"width"?: number
                  }
                  Relationships: [
                    
                  ]
                },"user_badges": {
                  Row: {
                    "badge_id": string,"earned_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": string,"earned_at"?: string,"user_id": string
                  }
                  Update: {
                    "badge_id"?: string,"earned_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_badges_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_badges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_gear": {
                  Row: {
                    "count": number,"gear_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "count"?: number,"gear_id": string,"user_id": string
                  }
                  Update: {
                    "count"?: number,"gear_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_gear_gear_id_fkey"
      columns: ["gear_id"]
isOneToOne: false
      referencedRelation: "gear"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_gear_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_packs": {
                  Row: {
                    "badge_id": string,"created_at": string,"id": string,"opened_at": string | null,"pack_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "badge_id": string,"created_at"?: string,"id"?: string,"opened_at"?: string | null,"pack_id": string,"user_id": string
                  }
                  Update: {
                    "badge_id"?: string,"created_at"?: string,"id"?: string,"opened_at"?: string | null,"pack_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_packs_badge_id_fkey"
      columns: ["badge_id"]
isOneToOne: false
      referencedRelation: "badges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_packs_pack_id_fkey"
      columns: ["pack_id"]
isOneToOne: false
      referencedRelation: "packs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_packs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_trade":
{ Args: { "p_id": string }; Returns: undefined
                           },
"block_rider":
{ Args: { "p_id": string }; Returns: undefined
                           },
"can_see_profile":
{ Args: { "owner": string }; Returns: boolean
                           },
"check_in":
{ Args: { "p_accuracy": number,"p_at"?: string,"p_lat": number,"p_lng": number }; Returns: Json
                           },
"delete_account":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"find_rider":
{ Args: { "p_username": string }; Returns: {
              "display_name": string,"id": string,"rider_type": string,"username": string
            }[]
                           },
"is_friend":
{ Args: { "a": string,"b": string }; Returns: boolean
                           },
"my_friends":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar": Json,"display_name": string,"incoming": boolean,"other_id": string,"rider_type": string,"status": string,"username": string
            }[]
                           },
"nearest_geofences":
{ Args: { "p_lat": number,"p_limit"?: number,"p_lng": number }; Returns: {
              "id": string,"lat": number,"lng": number,"mountain": string,"name": string,"radius_m": number
            }[]
                           },
"open_pack":
{ Args: { "p_id": string }; Returns: string[]
                           },
"register_push_token":
{ Args: { "p_token": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
