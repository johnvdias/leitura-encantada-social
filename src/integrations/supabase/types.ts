export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          achievement_name: string
          achievement_type: string
          description: string | null
          earned_at: string
          emoji: string | null
          id: string
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_name: string
          achievement_type: string
          description?: string | null
          earned_at?: string
          emoji?: string | null
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          achievement_name?: string
          achievement_type?: string
          description?: string | null
          earned_at?: string
          emoji?: string | null
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      book_catalog: {
        Row: {
          authors: string | null
          cover_url: string | null
          created_at: string
          description: string | null
          genre: string | null
          google_books_id: string | null
          id: string
          isbn_10: string | null
          isbn_13: string | null
          language: string | null
          open_library_id: string | null
          page_count: number | null
          published_date: string | null
          publisher: string | null
          source: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authors?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          google_books_id?: string | null
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          language?: string | null
          open_library_id?: string | null
          page_count?: number | null
          published_date?: string | null
          publisher?: string | null
          source?: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          authors?: string | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          google_books_id?: string | null
          id?: string
          isbn_10?: string | null
          isbn_13?: string | null
          language?: string | null
          open_library_id?: string | null
          page_count?: number | null
          published_date?: string | null
          publisher?: string | null
          source?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      book_quotes: {
        Row: {
          book_id: string
          content: string
          created_at: string
          id: string
          page_number: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          content: string
          created_at?: string
          id?: string
          page_number?: number | null
          user_id: string
        }
        Update: {
          book_id?: string
          content?: string
          created_at?: string
          id?: string
          page_number?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_quotes_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      book_recommendation_dismissals: {
        Row: {
          book_key: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_key: string
          created_at?: string
          user_id: string
        }
        Update: {
          book_key?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_recommendation_dismissals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      book_search_cache: {
        Row: {
          created_at: string
          expires_at: string
          external_id: string | null
          id: string
          isbn: string | null
          normalized_query: string | null
          provider: string
          response_data: NonNullable<Json>
          search_query: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          external_id?: string | null
          id?: string
          isbn?: string | null
          normalized_query?: string | null
          provider: string
          response_data: NonNullable<Json>
          search_query: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          external_id?: string | null
          id?: string
          isbn?: string | null
          normalized_query?: string | null
          provider?: string
          response_data?: NonNullable<Json>
          search_query?: string
          updated_at?: string
        }
        Relationships: []
      }
      book_search_log: {
        Row: {
          created_at: string
          id: string
          query: string
          resolved_by: string
          search_type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          query: string
          resolved_by: string
          search_type: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          query?: string
          resolved_by?: string
          search_type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      books: {
        Row: {
          author: string | null
          completed_at: string | null
          cover_url: string | null
          created_at: string
          current_page: number | null
          description: string | null
          format: string
          genre: string | null
          id: string
          last_read_at: string | null
          loved: boolean
          pages: number | null
          personal_notes: string | null
          rating: number | null
          reading_progress: number
          reading_status: string
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          completed_at?: string | null
          cover_url?: string | null
          created_at?: string
          current_page?: number | null
          description?: string | null
          format?: string
          genre?: string | null
          id?: string
          last_read_at?: string | null
          loved?: boolean
          pages?: number | null
          personal_notes?: string | null
          rating?: number | null
          reading_progress?: number
          reading_status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          author?: string | null
          completed_at?: string | null
          cover_url?: string | null
          created_at?: string
          current_page?: number | null
          description?: string | null
          format?: string
          genre?: string | null
          id?: string
          last_read_at?: string | null
          loved?: boolean
          pages?: number | null
          personal_notes?: string | null
          rating?: number | null
          reading_progress?: number
          reading_status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          joined_at: string | null
          progress: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          joined_at?: string | null
          progress?: number
          status?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          joined_at?: string | null
          progress?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      challenges: {
        Row: {
          book_id: string | null
          created_at: string
          creator_id: string | null
          description: string | null
          end_date: string
          goal_type: string
          goal_value: number
          id: string
          name: string
          start_date: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          end_date: string
          goal_type: string
          goal_value: number
          id?: string
          name: string
          start_date: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          creator_id?: string | null
          description?: string | null
          end_date?: string
          goal_type?: string
          goal_value?: number
          id?: string
          name?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenges_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenges_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_award_editions: {
        Row: {
          closed_at: string | null
          club_id: string
          created_at: string
          created_by: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          club_id: string
          created_at?: string
          created_by: string
          id?: string
          status?: string
        }
        Update: {
          closed_at?: string | null
          club_id?: string
          created_at?: string
          created_by?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_award_editions_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_award_votes: {
        Row: {
          category_key: string
          created_at: string
          edition_id: string
          id: string
          nominee_id: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          category_key: string
          created_at?: string
          edition_id: string
          id?: string
          nominee_id: string
          voter_id: string
        }
        Update: {
          category_key?: string
          created_at?: string
          edition_id?: string
          id?: string
          nominee_id?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_award_votes_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "club_award_editions"
            referencedColumns: ["id"]
          },
        ]
      }
      club_book_poll_options: {
        Row: {
          author: string
          cover_url: string | null
          created_at: string
          description: string | null
          genre: string | null
          id: string
          pages: number | null
          poll_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          id?: string
          pages?: number | null
          poll_id: string
          title: string
        }
        Update: {
          author?: string
          cover_url?: string | null
          created_at?: string
          description?: string | null
          genre?: string | null
          id?: string
          pages?: number | null
          poll_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_book_poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "club_book_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      club_book_poll_votes: {
        Row: {
          created_at: string
          id: string
          option_id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_book_poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "club_book_poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_book_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "club_book_polls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_book_poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_book_polls: {
        Row: {
          claimed_by_current_book_id: string | null
          closed_at: string | null
          club_id: string
          created_at: string
          created_by: string
          id: string
          mode: string
          status: string
          winning_option_id: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_by_current_book_id?: string | null
          closed_at?: string | null
          club_id: string
          created_at?: string
          created_by: string
          id?: string
          mode?: string
          status?: string
          winning_option_id?: string | null
        }
        Update: {
          claimed_by_current_book_id?: string | null
          closed_at?: string | null
          club_id?: string
          created_at?: string
          created_by?: string
          id?: string
          mode?: string
          status?: string
          winning_option_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_book_polls_claimed_by_current_book_id_fkey"
            columns: ["claimed_by_current_book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_book_polls_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_book_polls_winning_option_id_fkey"
            columns: ["winning_option_id"]
            isOneToOne: false
            referencedRelation: "club_book_poll_options"
            referencedColumns: ["id"]
          },
        ]
      }
      club_discussions: {
        Row: {
          club_id: string
          content: string
          created_at: string
          id: string
          is_announcement: boolean
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          content: string
          created_at?: string
          id?: string
          is_announcement?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          club_id?: string
          content?: string
          created_at?: string
          id?: string
          is_announcement?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_discussions_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          club_id: string
          id: string
          joined_at: string
          role: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          id?: string
          joined_at?: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          club_id?: string
          id?: string
          joined_at?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_members_user_id_profiles_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_reading_queue: {
        Row: {
          book_id: string
          club_id: string
          created_at: string
          id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          book_id: string
          club_id: string
          created_at?: string
          id?: string
          position: number
        }
        Update: {
          book_id?: string
          club_id?: string
          created_at?: string
          id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_reading_queue_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_reading_queue_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_reading_schedules: {
        Row: {
          book_id: string | null
          club_id: string | null
          created_at: string
          creator_id: string | null
          current_streak: number
          end_date: string
          freezes_available: number
          id: string
          last_evaluated_date: string | null
          last_extended_date: string | null
          longest_streak: number
          name: string
          reading_goal: Json | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          club_id?: string | null
          created_at?: string
          creator_id?: string | null
          current_streak?: number
          end_date: string
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          name: string
          reading_goal?: Json | null
          start_date: string
        }
        Update: {
          book_id?: string | null
          club_id?: string | null
          created_at?: string
          creator_id?: string | null
          current_streak?: number
          end_date?: string
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          name?: string
          reading_goal?: Json | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_reading_schedules_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_reading_schedules_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_reading_schedules_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_schedule_participants: {
        Row: {
          club_schedule_id: string
          joined_at: string
          progress: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_schedule_id: string
          joined_at?: string
          progress?: number
          user_id: string
        }
        Update: {
          club_schedule_id?: string
          joined_at?: string
          progress?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_schedule_participants_club_schedule_id_fkey"
            columns: ["club_schedule_id"]
            isOneToOne: false
            referencedRelation: "club_reading_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_schedule_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      clubs: {
        Row: {
          avatar_url: string | null
          created_at: string
          creator_id: string
          current_book_id: string | null
          description: string | null
          id: string
          invite_code: string | null
          is_private: boolean
          max_members: number | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          creator_id: string
          current_book_id?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          is_private?: boolean
          max_members?: number | null
          name: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          creator_id?: string
          current_book_id?: string | null
          description?: string | null
          id?: string
          invite_code?: string | null
          is_private?: boolean
          max_members?: number | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clubs_current_book_id_fkey"
            columns: ["current_book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_addressee_id_fkey"
            columns: ["addressee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "friendships_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      group_reading_schedules: {
        Row: {
          book_id: string | null
          created_at: string
          creator_id: string | null
          current_streak: number
          end_date: string
          freezes_available: number
          id: string
          last_evaluated_date: string | null
          last_extended_date: string | null
          longest_streak: number
          name: string
          reading_goal: Json | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          created_at?: string
          creator_id?: string | null
          current_streak?: number
          end_date: string
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          name: string
          reading_goal?: Json | null
          start_date: string
        }
        Update: {
          book_id?: string | null
          created_at?: string
          creator_id?: string | null
          current_streak?: number
          end_date?: string
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          name?: string
          reading_goal?: Json | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_reading_schedules_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_reading_schedules_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          content: string | null
          created_at: string
          id: string
          is_read: boolean
          related_id: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          related_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          related_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      nudges: {
        Row: {
          created_at: string
          id: string
          is_read: boolean | null
          message: string | null
          receiver_id: string | null
          sender_id: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          type: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string | null
          receiver_id?: string | null
          sender_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "nudges_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "nudges_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          parent_comment_id: string | null
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parent_comment_id?: string | null
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          book_id: string | null
          club_id: string | null
          content: string
          created_at: string
          id: string
          post_type: string
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          club_id?: string | null
          content: string
          created_at?: string
          id?: string
          post_type?: string
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          book_id?: string | null
          club_id?: string | null
          content?: string
          created_at?: string
          id?: string
          post_type?: string
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_posts_user_id"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "posts_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          annual_books_goal: number | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          id: string
          notification_preferences: NonNullable<Json>
          reading_goal: number | null
          reading_streak_current: number
          reading_streak_freezes: number
          reading_streak_last_evaluated: string | null
          reading_streak_last_frozen_date: string | null
          reading_streak_longest: number
          requires_avatar_setup: boolean
          shelf_theme: string
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          annual_books_goal?: number | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          notification_preferences?: NonNullable<Json>
          reading_goal?: number | null
          reading_streak_current?: number
          reading_streak_freezes?: number
          reading_streak_last_evaluated?: string | null
          reading_streak_last_frozen_date?: string | null
          reading_streak_longest?: number
          requires_avatar_setup?: boolean
          shelf_theme?: string
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          annual_books_goal?: number | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          notification_preferences?: NonNullable<Json>
          reading_goal?: number | null
          reading_streak_current?: number
          reading_streak_freezes?: number
          reading_streak_last_evaluated?: string | null
          reading_streak_last_frozen_date?: string | null
          reading_streak_longest?: number
          requires_avatar_setup?: boolean
          shelf_theme?: string
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          created_at: string
          id: string
          subscription: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subscription: NonNullable<Json>
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          subscription?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      reading_history: {
        Row: {
          book_id: string
          created_at: string
          id: string
          new_progress: number
          notes: string | null
          pages_read: number | null
          previous_progress: number
          reading_session_minutes: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          id?: string
          new_progress?: number
          notes?: string | null
          pages_read?: number | null
          previous_progress?: number
          reading_session_minutes?: number | null
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          id?: string
          new_progress?: number
          notes?: string | null
          pages_read?: number | null
          previous_progress?: number
          reading_session_minutes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_history_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_participants: {
        Row: {
          joined_at: string | null
          schedule_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string | null
          schedule_id: string
          status?: string
          user_id: string
        }
        Update: {
          joined_at?: string | null
          schedule_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_participants_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "group_reading_schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      streak_partnerships: {
        Row: {
          created_at: string
          current_streak: number
          freezes_available: number
          id: string
          last_evaluated_date: string | null
          last_extended_date: string | null
          longest_streak: number
          requested_by: string
          status: string
          updated_at: string
          user_a_id: string
          user_b_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_streak?: number
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          requested_by: string
          status?: string
          updated_at?: string
          user_a_id: string
          user_b_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          freezes_available?: number
          id?: string
          last_evaluated_date?: string | null
          last_extended_date?: string | null
          longest_streak?: number
          requested_by?: string
          status?: string
          updated_at?: string
          user_a_id?: string
          user_b_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_partnerships_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "streak_partnerships_user_a_id_fkey"
            columns: ["user_a_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "streak_partnerships_user_b_id_fkey"
            columns: ["user_b_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      end_streak_partnership: {
        Args: { p_partnership_id: string }
        Returns: undefined
      }
      ensure_creator_is_approved: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_club_rankings: {
        Args: { p_club_id: string; p_end_date?: string; p_start_date?: string }
        Returns: Json
      }
      get_club_schedule_progress: {
        Args: { p_schedule_id: string }
        Returns: {
          current_page: number
          has_book: boolean
          pages_today: number
          reading_progress: number
          user_id: string
        }[]
      }
      get_club_weekly_ranking: { Args: { p_club_id: string }; Returns: Json }
      get_cron_secret: { Args: { secret_name: string }; Returns: string }
      get_literary_compatibility: {
        Args: { p_other_user_id: string }
        Returns: Json
      }
      get_streak_partnership_progress: {
        Args: { p_partnership_id: string }
        Returns: Json
      }
      is_approved_club_member: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: boolean
      }
      is_challenge_creator: {
        Args: { p_challenge_id: string; p_user_id: string }
        Returns: boolean
      }
      is_challenge_participant: {
        Args: { p_challenge_id: string; p_user_id: string }
        Returns: boolean
      }
      is_club_creator: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: boolean
      }
      is_club_member: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: boolean
      }
      is_club_public: { Args: { p_club_id: string }; Returns: boolean }
      is_schedule_creator: {
        Args: { p_schedule_id: string; p_user_id: string }
        Returns: boolean
      }
      is_schedule_participant: {
        Args: { p_schedule_id: string; p_user_id: string }
        Returns: boolean
      }
      join_club_by_invite_code: {
        Args: { p_invite_code: string }
        Returns: string
      }
      regenerate_club_invite_code: {
        Args: { p_club_id: string }
        Returns: string
      }
      remove_club_member: {
        Args: { p_club_id: string; p_user_id: string }
        Returns: undefined
      }
      request_streak_partnership: {
        Args: { p_friend_id: string }
        Returns: string
      }
      respond_to_streak_partnership: {
        Args: { p_accept: boolean; p_partnership_id: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      upsert_book_catalog: {
        Args: {
          p_authors?: string
          p_cover_url?: string
          p_description?: string
          p_genre?: string
          p_google_books_id?: string
          p_isbn_10?: string
          p_isbn_13?: string
          p_language?: string
          p_open_library_id?: string
          p_page_count?: number
          p_published_date?: string
          p_publisher?: string
          p_source?: string
          p_subtitle?: string
          p_title: string
        }
        Returns: string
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
