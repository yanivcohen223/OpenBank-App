package com.banking.config;

import com.banking.service.InvestmentAdvisor;
import com.banking.service.InvestmentTools;
import com.banking.service.SwitchableChatLanguageModel;
import dev.langchain4j.memory.chat.MessageWindowChatMemory;
import dev.langchain4j.model.chat.ChatLanguageModel;
import dev.langchain4j.model.openai.OpenAiChatModel;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import dev.langchain4j.service.AiServices;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AiAgentConfig {

        @Value("${langchain4j.openai.api-key}")
        private String openAiApiKey;

        @Value("${langchain4j.googleai.gemini.api-key}")
        private String geminiApiKey;

        @Value("${ai.provider:gemini}")
        private String initialProvider;

        @jakarta.annotation.PostConstruct
        public void logApiKeyStatus() {
                System.out.println("---------- AI CONFIG DEBUG ----------");
                System.out.println("Initial AI Provider: " + initialProvider);
                if (geminiApiKey != null) {
                        System.out.println("Gemini API Key Length: " + geminiApiKey.trim().length());
                        System.out.println("Gemini API Key Starts With: " + (geminiApiKey.trim().length() > 5
                                        ? geminiApiKey.trim().substring(0, 5) + "..."
                                        : "TOO SHORT"));
                } else {
                        System.out.println("Gemini API Key is NULL");
                }

                if (openAiApiKey != null) {
                        System.out.println("OpenAI API Key Length: " + openAiApiKey.trim().length());
                } else {
                        System.out.println("OpenAI API Key is NULL");
                }
                System.out.println("Gemini Model Name: gemini-2.5-flash");
                System.out.println("Initializing Gemini with model: gemini-2.5-flash");
                System.out.println("-------------------------------------");
        }

        @Bean
        public SwitchableChatLanguageModel switchableChatLanguageModel() {
                ChatLanguageModel openAi = OpenAiChatModel.builder()
                                .apiKey(openAiApiKey.trim())
                                .modelName("gpt-3.5-turbo")
                                .build();

                ChatLanguageModel gemini = GoogleAiGeminiChatModel.builder()
                                .apiKey(geminiApiKey.trim())
                                .modelName("gemini-2.5-flash")
                                .build();

                return new SwitchableChatLanguageModel(openAi, gemini, initialProvider);
        }

        @Bean
        public InvestmentAdvisor investmentAdvisor(SwitchableChatLanguageModel chatLanguageModel,
                        InvestmentTools investmentTools) {
                return AiServices.builder(InvestmentAdvisor.class)
                                .chatLanguageModel(chatLanguageModel)
                                .chatMemory(MessageWindowChatMemory.withMaxMessages(10))
                                .tools(investmentTools)
                                .build();
        }
}
