package com.banking.controller;

import com.banking.service.InvestmentAdvisor;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = { "http://localhost:5173", "http://127.0.0.1:5173" }, allowedHeaders = "*")
public class AiController {

    private final InvestmentAdvisor investmentAdvisor;

    public AiController(InvestmentAdvisor investmentAdvisor) {
        this.investmentAdvisor = investmentAdvisor;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(@RequestBody Map<String, Object> payload) {
        String userMessage = (String) payload.get("message");

        // Pass the raw user message to the Agent.
        // The Agent (LangChain4j) will use its Tools to fetch context (balance, market
        // data) automatically if needed.
        String aiResponse = investmentAdvisor.chat(userMessage);

        Map<String, String> response = new HashMap<>();
        response.put("response", aiResponse);
        return ResponseEntity.ok(response);
    }
}
