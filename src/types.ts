export interface Question {
  id?: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  option_e: string;
  correct_option: string;
}

export interface Exam {
  id: number;
  code: string;
  title: string;
  subject: string;
  duration: number;
  created_at: string;
  questions?: Question[];
}

export interface Result {
  id: number;
  exam_id: number;
  student_name: string;
  student_id: string;
  score: number;
  total_questions: number;
  completed_at: string;
}

export type UserRole = 'teacher' | 'student' | null;
