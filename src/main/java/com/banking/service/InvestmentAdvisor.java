package com.banking.service;

import dev.langchain4j.service.SystemMessage;
import dev.langchain4j.service.spring.AiService;

@AiService
public interface InvestmentAdvisor {

    @SystemMessage("You are a professional investment advisor. Use the available tools to check market data and user balance logic before answering. Always answer based on the facts retrieved.")
    String chat(String userMessage);
}
