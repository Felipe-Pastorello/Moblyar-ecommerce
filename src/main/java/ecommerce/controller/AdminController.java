package ecommerce.controller;

import ecommerce.entity.Pedidos;
import ecommerce.entity.StatusPedido;
import ecommerce.service.PedidoService;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.LocalDateTime;
import java.util.Arrays;
import org.springframework.http.ResponseEntity;
import java.util.Map;

@Controller
public class AdminController {

    private final PedidoService pedidoService;

    public AdminController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    //Requisição da Tela de Admin
    @GetMapping("/admin")
    public String admin() {
        return "redirect:/admin/produtos";
    }

    //Requisição dos filtros de Pedidos
    @GetMapping("/admin/pedidos")
    public String pedidos(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) String status,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataInicio,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataFim,
            @RequestParam(required = false) Double precoMin,
            @RequestParam(required = false) Double precoMax,
            @RequestParam(defaultValue = "0") int pagina,
            Model model,
            RedirectAttributes redirectAttributes) {

        StatusPedido statusSelecionado = null;

        if (status != null && !status.isBlank()) {
            try {
                statusSelecionado = StatusPedido.valueOf(status);
            } catch (IllegalArgumentException e) {
                redirectAttributes.addFlashAttribute(
                        "erro", "O status selecionado é inválido."
                );
                return "redirect:/admin/pedidos";
            }
        }

        LocalDateTime inicio = dataInicio == null ? null : dataInicio.atStartOfDay();

        LocalDateTime fim = dataFim == null ? null : dataFim.atTime(LocalTime.MAX);

        try {Page<Pedidos> paginaPedidos = pedidoService.buscarPedidosAdmin(busca, statusSelecionado, inicio, fim, precoMin, precoMax, pagina, 10);

            model.addAttribute("paginaPedidos", paginaPedidos);
            model.addAttribute("statusDisponiveis",
                    Arrays.asList(StatusPedido.values()));

            model.addAttribute("busca", busca);
            model.addAttribute("statusSelecionado", status);
            model.addAttribute("dataInicio", dataInicio);
            model.addAttribute("dataFim", dataFim);
            model.addAttribute("precoMin", precoMin);
            model.addAttribute("precoMax", precoMax);

            return "admin/pedidos";

        } catch (IllegalArgumentException e) {
            redirectAttributes.addFlashAttribute("erro", e.getMessage());
            return "redirect:/admin/pedidos";
        }
    }

    //Requisição para alterar status de determinado pedido
    @PostMapping("/admin/pedidos/{id}/status")
    @ResponseBody
    public ResponseEntity<Map<String, String>> atualizarStatus(@PathVariable Long id, @RequestParam String novoStatus) {

        try {
            StatusPedido statusPedido = StatusPedido.valueOf(novoStatus);

            pedidoService.atualizarStatus(id, statusPedido);

            return ResponseEntity.ok(Map.of(
                    "sucesso", "Status do pedido atualizado com sucesso.",
                    "status", statusPedido.name()
            ));

        } catch (IllegalArgumentException | IllegalStateException e) {

            return ResponseEntity.badRequest().body(Map.of(
                    "erro", e.getMessage()
            ));
        }
    }
}