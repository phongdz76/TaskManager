# TaskManager so với Jira và Notion

**Đánh giá ngày 21/12/2026** · Dành cho đội phát triển phần mềm, QA, BA và quản lý dự án.

TaskManager đã có workspace, project, mã issue, Kanban, backlog, sprint, tài liệu liên kết với issue và chat theo công việc. Khoảng trống lớn nhất nằm ở lúc bàn giao giữa các thành viên. Sau khi dev viết xong code, hệ thống chưa thể hiện rõ ai cần review, bản nào đã lên môi trường kiểm thử và QA đã nghiệm thu hay chưa.

**Đề xuất cho bản phát hành tiếp theo** là xử lý bốn rủi ro dữ liệu và triển khai trọn vẹn một luồng từ báo lỗi đến QA xác nhận. Sau đó mới mở rộng sang báo cáo, tích hợp Git và wiki cộng tác. Có thể dùng luồng mẫu ở mục 3 để nghiệm thu bản phát hành.

## 1. So sánh theo công việc hằng ngày

| Nhu cầu của đội IT | TaskManager hiện có | Khả năng cần bổ sung | Tham chiếu |
|---|---|---|---|
| Tổ chức dự án | Workspace, project riêng tư hoặc dùng chung, vai trò thành viên | Hoàn thiện luồng nhận lời mời và áp dụng quyền nhất quán ở mọi màn hình | [Notion – cộng tác](https://www.notion.com/help/collaborate-within-a-workspace) |
| Tiếp nhận yêu cầu | Mã như `APP-128`, Task, Bug, Story, Epic, nhãn, checklist, tệp đính kèm | Mẫu Bug và Story, tiêu chí nghiệm thu, độ nghiêm trọng, người chịu trách nhiệm chính | [Jira – backlog](https://support.atlassian.com/jira-software-cloud/docs/enable-the-backlog/) |
| Chuyển việc giữa dev và QA | Ba trạng thái cố định, kéo thả trên board, lịch sử hoạt động | Code Review, Ready for QA, Testing, trả việc kèm lý do, quy tắc chuyển trạng thái theo dự án | [Jira – workflow](https://support.atlassian.com/jira-software-cloud/docs/what-are-jira-workflows/) |
| Theo dõi phụ thuộc | Có trường `parentId` trong dữ liệu | Hiển thị cây Epic → Story/Task → Subtask, liên kết việc chặn nhau và cảnh báo phụ thuộc | [Notion – công việc và phụ thuộc](https://www.notion.com/help/tasks-and-dependencies) |
| Lập kế hoạch | Backlog, sprint, mục tiêu, ngày bắt đầu và kết thúc, trường story points | Sắp thứ tự kéo thả, ước lượng ngay trên issue, xem riêng sprint đang chạy, lưu phạm vi ban đầu | [Notion – sprint](https://www.notion.com/help/sprints) |
| Tìm việc cần làm | Board, List, Calendar, Timeline, tìm nhanh bằng `Ctrl + K` | Tìm toàn bộ dữ liệu được phép xem, lưu bộ lọc, chia sẻ chế độ xem và ghim vào sidebar | [Notion – chế độ xem và bộ lọc](https://www.notion.com/help/views-filters-and-sorts) |
| Theo dõi mã nguồn | Có mã issue để tham chiếu | Liên kết branch, commit, pull request, kết quả build, môi trường triển khai và bản phát hành | [Jira – dữ liệu phát triển](https://support.atlassian.com/jira-cloud-administration/docs/what-development-data-can-i-view-in-jira-software/) |
| Tổng kết sprint | Dashboard thống kê trạng thái, ưu tiên và số lượng task | So sánh cam kết với thực tế, việc phát sinh, việc chuyển tiếp và thời gian chờ review hoặc QA | [Jira – báo cáo sprint](https://support.atlassian.com/jira-software-cloud/docs/view-and-understand-the-sprint-report/) |
| Viết và tra cứu tài liệu | Trình soạn thảo theo block, trang con, lưu phiên bản thủ công, khôi phục, thùng rác và liên kết hai chiều với issue | Tự lưu, xử lý xung đột, bình luận theo đoạn, người phụ trách và ngày rà soát tài liệu | [Notion – wiki và xác minh trang](https://www.notion.com/help/wikis-and-verified-pages) |
| Trao đổi và ra quyết định | Chat cá nhân, chat theo task, trả lời tin nhắn, gửi ảnh, thông báo | Tạo issue hoặc ghi quyết định vào tài liệu từ tin nhắn, giữ liên kết về cuộc trao đổi gốc | [Notion – cộng tác](https://www.notion.com/help/collaborate-within-a-workspace) |

Các liên kết trên mô tả tính năng tham khảo. Cột đề xuất là lựa chọn thiết kế dành cho TaskManager. Một trường đã có trong cơ sở dữ liệu vẫn có thể cần giao diện, phân quyền và kiểm thử trước khi dùng được trong công việc hằng ngày.

## 2. Bốn việc cần xử lý trước khi mở rộng tính năng

### P0-01 · Giữ lịch sử khi nhân viên nghỉ việc

[userController.js](backend/controllers/userController.js#L214) gọi `Task.deleteMany({ createdBy: user._id })` khi xóa tài khoản. Thao tác này có thể xóa cả issue do nhân viên tạo cho người khác thực hiện.

- [ ] Vô hiệu hóa tài khoản, giữ thông tin tác giả và chuyển giao việc đang mở. Tách thao tác xóa issue khỏi thao tác quản lý tài khoản.
- [ ] Cho phép lưu trữ và khôi phục issue đã xóa nhầm.
- **Nghiệm thu** — Tài khoản A tạo issue và giao cho B. Sau khi A nghỉ việc, B vẫn mở được issue, xem lịch sử và tiếp tục xử lý. Tổng số issue của dự án giữ nguyên.

### P0-02 · Hiển thị đủ công việc khi dự án vượt 100 issue

[ProjectBoardPage.jsx](frontend/Task-Manager/src/pages/Workspace/ProjectBoardPage.jsx#L266) lấy một trang với `limit: 100`, sau đó lọc trên dữ liệu đã tải. [API danh sách task](backend/controllers/taskController.js#L210) có phân trang. Các chế độ xem dùng chung danh sách này có thể bỏ sót công việc và tính thiếu điểm sprint.

- [ ] Đưa tìm kiếm và lọc về backend. Tải thêm theo trang hoặc cột, trả tổng số và tổng điểm trên toàn bộ tập kết quả.
- [ ] Dùng chung điều kiện lọc giữa Board, List, Backlog, Calendar và Timeline. Xét thêm điều kiện ngày và sprint của từng chế độ xem.
- **Nghiệm thu** — Với 101 issue, tìm được `APP-101` ngay khi mở dự án. Khi cả 101 issue có cùng sprint và mỗi issue có một điểm, tổng của sprint là 101 dù giao diện mới tải trang đầu.

### P0-03 · Thống nhất quyền truy cập tài liệu

[Danh sách tài liệu](backend/controllers/documentController.js#L56) kiểm tra quyền workspace, trong khi [trang chi tiết](backend/controllers/documentController.js#L205) kiểm tra thêm quyền theo tài liệu. Cần xử lý nguy cơ tiêu đề và thông tin liên kết của project riêng tư xuất hiện ở danh sách dùng chung.

- [ ] Áp dụng cùng chính sách cho danh sách, tìm kiếm, trang con, thùng rác và tài liệu gắn với issue.
- **Nghiệm thu** — Hai thành viên cùng workspace nhưng chỉ một người thuộc project riêng tư. Người còn lại không thấy tiêu đề, nội dung hay liên kết riêng tư. Cả hai vẫn truy cập được tài liệu chung.

### P0-04 · Bảo đảm bản clone mới có trình soạn thảo

[DocumentPage.jsx](frontend/Task-Manager/src/pages/Workspace/DocumentPage.jsx#L18) nhập `src/components/docs/BlockEditor.jsx`, nhưng quy tắc `docs/` trong [.gitignore](.gitignore#L43) cũng khớp với thư mục component này. Git có thể bỏ sót file khi đưa các trang mới vào kho mã.

- [ ] Nếu chỉ muốn bỏ qua tài liệu ở thư mục gốc, thu hẹp quy tắc thành `/docs/`. Kiểm tra Git đã theo dõi component cùng các file phụ thuộc.
- **Nghiệm thu** — Từ bản clone sạch, cài dependency, build frontend và mở được trang soạn thảo.

## 3. Luồng mẫu từ báo lỗi đến phát hành

Ví dụ xuyên suốt là `APP-128` — Đăng nhập Google thất bại trên Safari. Mỗi bước cần cho người tiếp theo biết họ phải làm gì và có thể kiểm tra kết quả ở đâu.

| Bước | Người thực hiện | Điều kiện để bàn giao |
|---|---|---|
| Backlog | BA hoặc QA | Ghi môi trường, bước tái hiện, kết quả mong đợi và thực tế, ảnh hoặc log, mức độ nghiêm trọng |
| To Do | PM và dev | Thống nhất người phụ trách, sprint, ước lượng và tiêu chí nghiệm thu |
| In Progress | Dev | Liên kết nhánh `fix/APP-128-google-login`, bổ sung kiểm thử và mở pull request |
| Code Review | Reviewer | Yêu cầu sửa kèm nhận xét hoặc duyệt khi kiểm tra đạt |
| Ready for QA | Dev hoặc hệ thống CI/CD | Cung cấp bản build, đường dẫn staging và hướng dẫn kiểm thử |
| Testing | QA | Kiểm tra Safari, Chrome và trường hợp token hết hạn. Nếu lỗi còn tồn tại, trả về In Progress kèm bằng chứng |
| Done | QA hoặc người có quyền nghiệm thu | Ghi kết quả đạt và phiên bản đã kiểm thử. Theo dõi việc triển khai production riêng theo bản phát hành |

Backlog là nơi tập hợp việc chưa đưa vào kế hoạch. Có thể quản lý bằng sprint và thứ tự ưu tiên để tránh tạo thêm một trạng thái trùng nghĩa. Dùng cờ `Blocked` ở bất kỳ bước nào, kèm lý do, thời điểm bị chặn và người có thể tháo gỡ.

### Chi tiết issue cần có trên cùng một màn hình

- **Nội dung** gồm mô tả, tiêu chí nghiệm thu, checklist, ảnh, tài liệu đặc tả và công việc con.
- **Trách nhiệm** gồm người báo, người chịu trách nhiệm chính, reviewer, QA và người theo dõi.
- **Kế hoạch** gồm project, loại issue, ưu tiên, mức độ nghiêm trọng của bug, sprint, điểm, hạn, ước lượng thời gian và phiên bản dự kiến.
- **Liên kết** gồm issue cha, công việc đang chặn hoặc bị chặn, lỗi trùng, pull request, kết quả build và bản triển khai.
- **Lịch sử** ghi người thay đổi, thời gian, giá trị trước và sau, bình luận, tệp và nhật ký làm việc.

[Task.js](backend/models/Task.js#L32) đang giới hạn trạng thái ở `Pending`, `In-Progress`, `Completed`. Có thể ánh xạ lần lượt sang To Do, In Progress, Done khi nâng cấp. Tận dụng [các trường đã có](backend/models/Task.js#L103) và [IssueSidePeek.jsx](frontend/Task-Manager/src/components/workspace/IssueSidePeek.jsx) để tránh nhập cùng thông tin ở nhiều màn hình.

## 4. Backlog đề xuất

**P1** phục vụ bàn giao công việc hằng ngày. **P2** mở rộng khả năng cộng tác, tự động hóa và báo cáo sau khi dữ liệu đã ổn định.

| Mã | Công việc | Tiêu chí nghiệm thu chính |
|---|---|---|
| P1-01 | Thống nhất form tạo nhanh, form đầy đủ và màn hình chi tiết | Cùng một issue giữ nguyên project, loại, người phụ trách, sprint, điểm và việc cha khi mở từ mọi đường dẫn. Quyền sửa trên giao diện khớp API |
| P1-02 | Thêm workflow review và QA | Chạy được luồng mẫu ở mục 3, bao gồm reviewer yêu cầu sửa và QA trả lỗi. Hoàn tất checklist không tự kết thúc issue |
| P1-03 | Hoàn thiện phân cấp và quan hệ phụ thuộc | Xem được Epic → Story/Task → Subtask. Liên kết chặn hiển thị ở cả hai đầu. Ngăn việc tự làm cha của chính nó |
| P1-04 | Hoàn thiện backlog và sprint | Kéo thả thứ tự được lưu sau khi tải lại. Xem riêng sprint đang hoạt động, tổng điểm và việc phát sinh giữa kỳ |
| P1-05 | Tạo My Work và bộ lọc lưu được | Ghim các danh sách Việc của tôi, Chờ tôi review, QA cần kiểm thử lại, Đang bị chặn. Chia sẻ bộ lọc vẫn tôn trọng quyền người xem |
| P1-06 | Bảo vệ nội dung tài liệu | Hiện Đang lưu, Đã lưu hoặc Lưu thất bại. Cảnh báo trước khi thoát nếu còn thay đổi. Hai người sửa cùng phiên bản không âm thầm ghi đè nhau |
| P1-07 | Liên kết GitHub hoặc GitLab | Từ mã issue, mở được branch, commit, pull request, build và staging đúng repository. Sự kiện gửi trùng không tạo hoạt động lặp |
| P2-01 | Báo cáo sprint và thời gian chờ | Sau khi đóng sprint vẫn xem được phạm vi ban đầu, việc thêm hoặc bỏ, điểm hoàn thành và việc chuyển tiếp |
| P2-02 | Tự động hóa và quản lý phát hành | Cấu hình sự kiện, điều kiện, hành động và xem lịch sử chạy. Merge chỉ chuyển sang bước QA khi bản kiểm thử sẵn sàng |
| P2-03 | Wiki cộng tác | Bình luận theo đoạn, nhắc tên, đánh dấu đã xử lý, phân công chủ tài liệu, hẹn ngày rà soát và khôi phục phiên bản |
| P2-04 | Chat gắn với công việc | Tạo Bug hoặc ghi quyết định vào tài liệu từ tin nhắn, truy ngược được nguồn trong phạm vi quyền xem |
| P2-05 | Trường tùy chỉnh và mẫu | Dự án tự thêm trường môi trường, mức độ lỗi và mẫu Bug, Story, API, biên bản họp hoặc báo cáo sự cố |
| P2-06 | Tối ưu giao diện | Thu gọn sidebar, ghim mục hay dùng, sửa trực tiếp trong bảng, chọn nhiều dòng, giữ bộ lọc và kiểm tra cả tiếng Việt lẫn tiếng Anh |

### Các lưu ý kỹ thuật khi triển khai

1. **Sprint** — [sprintController.js](backend/controllers/sprintController.js#L108) có thể đưa việc chưa xong về backlog bằng cách xóa `sprintId`. Lưu danh sách issue và điểm lúc bắt đầu, các thay đổi trong kỳ và kết quả trước khi đóng. Bắt đầu ghi dữ liệu này ngay khi làm P1-04.
2. **Tài liệu** — [DocumentPage.jsx](frontend/Task-Manager/src/pages/Workspace/DocumentPage.jsx#L87) lưu thủ công. [server.js](backend/server.js#L36) đặt giới hạn JSON là 32 KB. Kiểm thử trang dài, báo lỗi rõ khi quá giới hạn và cân nhắc cấu hình riêng cho API tài liệu. Tách tự lưu bản nháp khỏi mốc phiên bản người dùng chủ động tạo.
3. **Git và CI/CD** — Ánh xạ repository với workspace và project trước khi tìm mã issue. Có thể bắt đầu bằng liên kết pull request thủ công để cả đội dùng thử quy trình trước khi kết nối webhook. Xem thêm [tích hợp GitHub của Notion](https://www.notion.com/help/github).
4. **Tìm kiếm** — Tận dụng [CommandPalette.jsx](frontend/Task-Manager/src/components/workspace/CommandPalette.jsx) và API tìm nội dung tài liệu. Ưu tiên truy vấn theo người, sprint, trạng thái và nhãn trước khi xây ngôn ngữ truy vấn kiểu [JQL](https://support.atlassian.com/jira-software-cloud/docs/what-is-advanced-search-in-jira-cloud).
5. **Kiến trúc** — Tiếp tục dùng React, Node.js, Express, MongoDB và Socket.IO hiện có. Tận dụng [IssueActivity](backend/models/IssueActivity.js) cho lịch sử thay đổi. Chỉ bổ sung công cụ cộng tác thời gian thực, hàng đợi hoặc máy tìm kiếm riêng khi có yêu cầu đo được.

## 5. Đo hiệu quả theo vai trò

| Vai trò | Cần thấy khi mở ứng dụng | Chỉ số theo dõi |
|---|---|---|
| Developer | Việc ưu tiên hôm nay, pull request chờ review, build lỗi, công việc bị chặn | Thời gian từ lúc bắt đầu đến Done, thời gian chờ review |
| QA | Bản staging cần test, lỗi kiểm thử lại, tiêu chí nghiệm thu, bằng chứng cũ | Thời gian chờ kiểm thử và tỷ lệ issue phải mở lại |
| PM và trưởng nhóm | Tiến độ sprint, phạm vi thay đổi, việc đang chặn và người có thể xử lý | Điểm cam kết, điểm hoàn thành, việc chuyển tiếp, biểu đồ burndown và xu hướng qua các sprint |
| BA và người phụ trách tài liệu | Đặc tả liên quan đến từng issue, câu hỏi chưa xử lý, tài liệu tới hạn rà soát | Số câu hỏi chưa giải quyết và tài liệu quá hạn rà soát |

Ghi nhận số liệu trong hai sprint đầu để có mốc so sánh. Khi đánh giá thay đổi, dùng cùng cách tính cho từng sprint. Ví dụ, thời gian chờ QA tính từ lúc có bản staging sẵn sàng đến khi QA bắt đầu test. Tách thời gian chờ khỏi thời gian kiểm thử để biết nhóm cần cải thiện ở đâu.

## 6. Lộ trình và phạm vi kiểm chứng

| Giai đoạn | Kết quả cần đạt | Ước lượng ban đầu |
|---|---|---|
| 1. Ổn định dữ liệu | Hoàn thành P0-01 đến P0-04, có kiểm thử hồi quy và bản build sạch | 1–2 tuần |
| 2. Bàn giao công việc | Dev, reviewer và QA chạy được luồng mẫu, dùng chung chi tiết issue và quan hệ phụ thuộc | 3–4 tuần |
| 3. Lập kế hoạch | Backlog có thứ tự, lưu lịch sử sprint, có My Work và báo cáo cơ bản | 3–4 tuần |
| 4. Kết nối mã nguồn | Một nhà cung cấp Git, theo dõi CI/CD, quy tắc tự động và bản phát hành | 3–5 tuần |
| 5. Wiki cộng tác | Mẫu, bình luận, quản lý phiên bản và cộng tác trên tài liệu. Có thể đưa tự lưu và chống ghi đè lên sớm nếu nhóm đang dùng Docs hằng ngày | 4–6 tuần |
| 6. Tối ưu theo phản hồi | Dashboard theo vai trò, tìm kiếm, phím tắt, hiệu năng và trải nghiệm song ngữ | 2–4 tuần |

Ước lượng dành cho một lập trình viên full-stack làm toàn thời gian với phạm vi cơ bản, có kiểm thử. Đây là mốc lập kế hoạch sơ bộ. Cần ước lượng lại sau khi chốt quy tắc phân quyền, nhà cung cấp Git và mức độ chỉnh sửa đồng thời. Database tùy biến đầy đủ với Relation, Formula và Rollup nằm ngoài phạm vi ước lượng này.

### Cơ sở đánh giá

- Bản rà soát sử dụng mã nguồn trong thư mục làm việc ngày 21/12/2026, bao gồm các thay đổi chưa commit. Các liên kết dòng có thể dịch chuyển khi source thay đổi.
- Trong lần đánh giá, 129 bài kiểm thử frontend và 7 bài kiểm thử backend chọn lọc đã đạt. Ba bộ backend là [workspace và project](tests/backend-tests/workspace-project.test.js), [workflow](tests/backend-tests/issue-workflow.test.js) và [tài liệu và sprint](tests/backend-tests/docs-sprint.test.js).
- Trên Chrome với API giả lập có 101 issue, trang List chỉ tải 100 dòng và tìm `APP-101` không thấy kết quả. Đây là kiểm tra giao diện với dữ liệu giả lập.
- Các nhận định về xóa tài khoản, quyền tài liệu và giới hạn lưu dựa trên đọc mã nguồn. Quy tắc bỏ qua BlockEditor đã được kiểm tra bằng Git. Chưa thực hiện thao tác xóa trên dữ liệu thật, kiểm thử tải, khảo sát người dùng hay xác nhận lỗi build trên bản clone sạch.
