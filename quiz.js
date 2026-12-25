// Ngân hàng câu hỏi thi bằng lái: câu hỏi|đáp án đúng|3 đáp án sai
const L = s => s.split('\n');
const COMMON = L(`Đèn tín hiệu màu đỏ nghĩa là gì?|Dừng lại trước vạch dừng|Đi chậm|Được đi thẳng|Bấm còi rồi đi
Đèn vàng bật sáng, chưa qua vạch dừng thì phải làm gì?|Dừng lại trước vạch|Tăng ga vượt qua|Đi bình thường|Lùi xe
Ở Việt Nam, xe đi bên nào theo chiều đi của mình?|Bên phải|Bên trái|Giữa đường|Bên nào cũng được
Hiệu lệnh nào phải chấp hành trước tiên?|Người điều khiển giao thông|Đèn tín hiệu|Biển báo|Vạch kẻ đường
Biển tròn viền đỏ, nền trắng thường là biển gì?|Biển cấm|Biển chỉ dẫn|Biển nguy hiểm|Biển phụ
Biển tam giác viền đỏ, nền vàng là biển gì?|Cảnh báo nguy hiểm|Cấm|Hiệu lệnh|Chỉ dẫn
Biển tròn nền xanh, hình vẽ trắng là biển gì?|Hiệu lệnh|Cấm|Nguy hiểm|Tạm thời
Biển đỏ có vạch ngang trắng nghĩa là gì?|Cấm đi ngược chiều|Cấm đỗ xe|Hết mọi lệnh cấm|Đường ưu tiên
Vạch liền giữa hai làn xe có ý nghĩa gì?|Không được lấn làn, đè vạch|Được vượt tự do|Chỗ đỗ xe|Làn xe đạp
Khi muốn chuyển hướng phải làm gì?|Giảm tốc và bật tín hiệu rẽ|Chỉ bấm còi|Tăng tốc|Rẽ ngay
Đến vạch người đi bộ có người đang qua đường phải làm gì?|Giảm tốc, nhường người đi bộ|Bấm còi để họ tránh|Lách qua|Tăng tốc
Nghe còi xe cứu thương phát tín hiệu ưu tiên phải làm gì?|Giảm tốc, tránh sang phải nhường đường|Chạy đua theo|Giữ nguyên làn|Dừng giữa đường
Uống rượu bia rồi lái xe thì thế nào?|Bị nghiêm cấm|Được nếu uống ít|Được vào ban đêm|Được nếu đi gần
Nơi nào không được vượt xe?|Trên cầu hẹp chỉ có một làn|Đường thẳng rộng|Đường có nhiều làn|Đường một chiều rộng
Khi trời mưa đường trơn nên làm gì?|Giảm tốc, tăng khoảng cách|Phanh gấp thường xuyên|Đi sát xe trước|Tăng tốc cho nhanh`);
module.exports = { moto: COMMON.concat(L(`Người ngồi trên xe máy phải đội gì?|Mũ bảo hiểm cài quai đúng cách|Mũ vải|Không cần đội|Mũ lưỡi trai
Lái xe máy trên 50 cm3 phải đủ bao nhiêu tuổi?|18|14|16|21
Xe máy thông thường được chở tối đa mấy người lớn phía sau?|1|2|3|Không giới hạn
Khi đang lái xe máy, hành vi nào bị cấm?|Cầm điện thoại để dùng|Bật đèn khi trời tối|Đội mũ bảo hiểm|Đi đúng làn
Xe máy có được đi vào đường cao tốc không?|Không|Được|Được nếu đội mũ|Được vào ban ngày
Phanh xe máy trên đường thẳng nên thế nào?|Giảm ga, dùng cả hai phanh từ từ|Chỉ bóp mạnh phanh trước|Tắt máy|Nhảy khỏi xe
Hành vi nào nguy hiểm, bị cấm?|Buông cả hai tay khi lái|Đi chậm|Nhìn gương|Bật xi nhan
Chở trẻ em trên xe máy cần chú ý gì?|Đội mũ phù hợp và ngồi an toàn|Cho đứng trên yên|Cho ngồi ngược|Không cần giữ
Gương chiếu hậu bên trái có tác dụng gì?|Quan sát phía sau bên trái|Trang trí|Chắn gió|Treo đồ
Ban đêm đi trong khu đông dân cư nên dùng đèn nào?|Đèn chiếu gần|Đèn chiếu xa|Tắt đèn|Đèn nhấp nháy
Kéo, đẩy xe khác khi đang lái xe máy thì sao?|Không được phép|Được nếu đi chậm|Được trong phố|Được nếu quen nhau
Qua đoạn đường ngập nước nên làm gì?|Đi chậm, giữ đều ga|Chạy thật nhanh|Đánh võng|Phanh liên tục
Trước khi đi nên kiểm tra gì?|Phanh, lốp, đèn, còi|Màu sơn|Tem xe|Yên đẹp hay không
Dàn hàng ngang nói chuyện khi đi xe máy là gì?|Hành vi vi phạm|Được khuyến khích|Được trên đường rộng|Được vào buổi tối
Sử dụng ô khi đang lái xe máy thì sao?|Bị cấm|Được khi mưa|Được khi nắng|Được nếu đi chậm`)), car: COMMON.concat(L(`Kính chắn gió bị mờ khi trời mưa nên làm gì?|Bật gạt mưa và sấy kính|Thò đầu ra nhìn|Chạy nhanh hơn|Tắt đèn
Lốp ô tô quá mòn gây nguy cơ gì?|Dễ trượt, phanh kém|Xe nhanh hơn|Đỡ tốn xăng|Không sao
Đèn báo nhiệt độ nước làm mát quá cao thì làm gì?|Dừng nơi an toàn, chờ nguội|Mở nắp két ngay|Chạy tiếp|Tăng ga
Phanh ABS có tác dụng gì?|Chống bó cứng bánh khi phanh gấp|Tăng tốc|Giảm tiếng ồn|Làm mát máy
Điểm mù của ô tô là gì?|Vùng người lái không quan sát được|Chỗ đỗ xe|Đèn bị hỏng|Gương bị bẩn
Khoảng cách với xe phía trước khi chạy nhanh nên thế nào?|Tăng lên|Giảm đi|Sát đuôi|Không cần giữ
Trời sương mù nên làm gì?|Đi chậm, dùng đèn chiếu gần hoặc đèn sương mù|Bật đèn chiếu xa|Vượt nhanh|Tắt đèn
Quay đầu xe bị cấm ở đâu?|Trên phần đường cho người đi bộ qua|Nơi có biển cho phép|Bãi đỗ rộng|Sân nhà
Dừng xe trong hầm đường bộ tuỳ ý có được không?|Không|Được|Được ban đêm|Được nếu bật đèn trong xe
Khi gặp đường giao với đường sắt có chuông reo thì sao?|Dừng lại đúng khoảng cách an toàn|Tăng tốc vượt|Đỗ trên ray|Lách qua rào chắn
Khởi hành xe số tự động cần làm gì trước?|Đạp phanh rồi mới vào số D|Đạp ga rồi vào số|Vào số khi đang tăng ga|Kéo còi
Rời xe số tự động sau khi đỗ nên để số nào?|P|D|R|N và nhả phanh tay
Khi xe bị nổ lốp nên làm gì?|Giữ chắc lái, giảm tốc từ từ|Phanh thật gấp|Đánh lái mạnh|Buông vô lăng
Chở quá số người quy định thì sao?|Vi phạm luật|Được trong phố|Được đi gần|Được ban đêm
Trước chuyến đi xa nên kiểm tra gì?|Phanh, lốp, dầu, nước, đèn|Màu sơn|Loa nhạc|Thảm sàn`), L(`Người ngồi ô tô ở vị trí có dây an toàn phải làm gì?|Thắt dây an toàn|Chỉ thắt khi đi xa|Không cần|Chỉ người lái thắt
Trước khi mở cửa xe cần làm gì?|Quan sát phía sau, thấy an toàn mới mở|Mở thật nhanh|Bấm còi rồi mở|Mở hết cỡ
Đỗ xe trên dốc cần làm gì?|Kéo phanh tay, chèn bánh nếu cần|Để số N|Chỉ tắt máy|Nhả phanh
Vào cao tốc phải làm gì?|Bật tín hiệu, nhường xe đang chạy|Lao thẳng vào làn trong|Dừng giữa làn tăng tốc|Đi vào làn khẩn cấp
Làn dừng khẩn cấp dùng để làm gì?|Dừng khi có sự cố|Vượt xe|Đỗ nghỉ tuỳ ý|Chạy nhanh
Lỡ qua lối ra trên cao tốc thì làm gì?|Đi tiếp đến lối ra sau|Lùi xe lại|Quay đầu|Đi ngược chiều
Xuống dốc dài nên làm gì?|Về số thấp để hãm bằng động cơ|Về số N|Tắt máy|Đạp phanh liên tục
Xe bị hỏng trên đường cần làm gì?|Bật đèn khẩn cấp và đặt biển cảnh báo|Bỏ xe đi|Đứng giữa đường vẫy|Tắt hết đèn
Dùng tay cầm điện thoại khi lái ô tô thì sao?|Bị cấm|Được khi tắc đường|Được khi đi chậm|Được nếu gọi ngắn
Đèn chiếu xa không nên dùng khi nào?|Gặp xe đi ngược chiều|Đường tối vắng|Ngoài đô thị không có xe|Kiểm tra xe
Lùi xe cần làm gì?|Quan sát kỹ, báo hiệu, lùi chậm|Lùi nhanh|Chỉ nhìn phía trước|Lùi trên cao tốc
Trẻ nhỏ đi ô tô nên ngồi ở đâu?|Ghế sau, có thiết bị an toàn phù hợp|Trong lòng người lái|Ghế trước đứng|Cốp xe
Buồn ngủ khi đang lái nên làm gì?|Dừng nghỉ ở nơi an toàn|Mở nhạc to và chạy tiếp|Tăng tốc|Nhắm mắt một lát
Đèn báo áp suất dầu sáng khi đang chạy thì làm gì?|Dừng nơi an toàn, tắt máy kiểm tra|Chạy tiếp|Tăng ga|Bật điều hoà
Vượt xe an toàn là vượt về phía nào theo quy tắc chung?|Bên trái|Bên phải|Lề đường|Làn ngược chiều lúc khuất`)) };
