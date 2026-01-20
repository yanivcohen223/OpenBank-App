package com.banking.controller;

import com.banking.service.InvestmentAdvisor;
import com.banking.service.SwitchableChatLanguageModel;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*")
public class AiController {

    private final InvestmentAdvisor investmentAdvisor;
    private final SwitchableChatLanguageModel switchableModel;

    public AiController(InvestmentAdvisor investmentAdvisor, SwitchableChatLanguageModel switchableModel) {
        this.investmentAdvisor = investmentAdvisor;
        this.switchableModel = switchableModel;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(@RequestBody Map<String, Object> payload) {
        String userMessage = (String) payload.get("message");
        String aiResponse = investmentAdvisor.chat(userMessage);

        Map<String, String> response = new HashMap<>();
        response.put("response", aiResponse);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/provider")
    public ResponseEntity<Map<String, String>> setProvider(@RequestBody Map<String, String> payload) {
        String provider = payload.get("provider");
        if (provider != null) {
            try {
                switchableModel.setProvider(provider);
                Map<String, String> response = new HashMap<>();
                response.put("message", "Switched to " + provider);
                response.put("currentProvider", switchableModel.getCurrentProvider());
                return ResponseEntity.ok(response);
            } catch (IllegalArgumentException e) {
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }
        return ResponseEntity.badRequest().body(Map.of("error", "Provider is required"));
    }

    @GetMapping("/provider")
    public ResponseEntity<Map<String, String>> getProvider() {
        Map<String, String> response = new HashMap<>();
        response.put("provider", switchableModel.getCurrentProvider());
        return ResponseEntity.ok(response);
    }
}
