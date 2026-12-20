import "./NotFoundPage.css";
import { navigate } from "../../router/index.js";

export function renderNotFound(container) {
  const section=document.createElement("section");
  section.className="panel not-found";
  section.innerHTML='<h1>404</h1><p>Không tìm thấy trang bạn yêu cầu.</p><button class="btn btn-primary" type="button">VỀ TRANG CHỦ</button>';
  section.querySelector("button").addEventListener("click",()=>navigate("/"));
  container.appendChild(section);
}
