import { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export interface SavedPrompt {
  id: string;
  name: string;
  content: string;
  isDefault?: boolean;
}

const DEFAULT_PROMPTS: SavedPrompt[] = [
  {
    id: 'default-1',
    name: '💰 Mẫu: Đầu tư cơ bản',
    content: `Hướng tiếp cận: So sánh lạm phát và lãi suất tiết kiệm. Đưa ra góc nhìn chân thực về việc tiền mất giá.
Cấu trúc:
1. Hook: Đặt vấn đề bằng một nghịch lý - Gửi tiết kiệm nhưng lại nghèo đi.
2. Phân tích: Giải thích cơ chế lạm phát cắn mòn sức mua (ví dụ bát phở cách đây 10 năm và bây giờ).
3. Đào sâu: Tại sao tâm lý sợ rủi ro lại là rủi ro lớn nhất.
4. Lối ra: Gợi ý các kênh đầu tư thay thế một cách tinh tế (không phím hàng, chỉ là thay đổi tư duy).
5. Kết: Cú chốt nội tâm để người nghe suy ngẫm.`,
    isDefault: true,
  },
  {
    id: 'default-2',
    name: '📊 Mẫu: Tâm lý chi tiêu',
    content: `Hướng tiếp cận: Phân tích tâm lý học hành vi đằng sau thói quen chi tiêu bốc đồng sau một ngày làm việc mệt mỏi.
Cấu trúc:
1. Hook: Sự trống rỗng sau khi chốt đơn.
2. Nỗi đau: Miêu tả một ngày dài làm việc, áp lực, và việc mua sắm như một liều dopamine ngắn hạn.
3. Sự thật: Bóc trần "Hiệu ứng Diderot" (vay mượn hoặc mua sắm liên tục để đồng bộ phong cách).
4. Khắc phục: Làm thế nào để trì hoãn sự thỏa mãn (Delayed Gratification) mà không cảm thấy khắc khổ.
5. Kết: Thông điệp an ủi nhưng vẫn thức tỉnh người xem.`,
    isDefault: true,
  },
  {
    id: 'default-3',
    name: '📉 Mẫu: Phân tích thị trường',
    content: `Hướng tiếp cận: Phân tích vĩ mô dưới góc nhìn cá nhân, bình thản và khách quan.
Cấu trúc:
1. Hook: Tại sao người giàu lại càng giàu lên trong khủng hoảng?
2. Bức tranh toàn cảnh: Giải thích chu kỳ kinh tế bằng những từ ngữ đơn giản, gần gũi.
3. Chấp nhận: Thừa nhận những khó khăn hiện tại (sa thải, giảm lương, lạm phát).
4. Phản biện: Trong nguy có cơ. Sự sụp đổ của cái cũ là nền tảng cho cái mới.
5. Hành động: Chúng ta cần chuẩn bị tâm lý và kỹ năng gì ngay lúc này, để tồn tại và phát triển.`,
    isDefault: true,
  }
];

const STORAGE_KEY = 'yt_faceless_saved_prompts';

export function usePrompts() {
  const [prompts, setPrompts] = useState<SavedPrompt[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setPrompts(JSON.parse(stored));
      } catch (err) {}
    }
  }, []);

  const savePrompt = (name: string, content: string) => {
    const newPrompt = { id: uuidv4(), name, content };
    const newPrompts = [...prompts, newPrompt];
    setPrompts(newPrompts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newPrompts));
  };

  const deletePrompt = (id: string) => {
    const newPrompts = prompts.filter(p => p.id !== id);
    setPrompts(newPrompts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newPrompts));
  };

  return { prompts: [...DEFAULT_PROMPTS, ...prompts], savePrompt, deletePrompt };
}

