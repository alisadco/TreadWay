package com.treadbay.backend.controller;

import com.treadbay.backend.dto.BoardDto;
import com.treadbay.backend.service.BoardService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/shops/{shopId}/board")
public class BoardController {

    private final BoardService boardService;

    public BoardController(BoardService boardService) {
        this.boardService = boardService;
    }

    @GetMapping
    public BoardDto load(@PathVariable Long shopId, Principal principal) {
        return boardService.load(shopId, principal);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable Long shopId, @Valid @RequestBody BoardDto request, Principal principal) {
        boardService.save(shopId, request, principal);
    }
}
